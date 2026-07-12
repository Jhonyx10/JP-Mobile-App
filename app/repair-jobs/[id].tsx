import { useLocalSearchParams, useRouter } from "expo-router";
import { Text, View, ActivityIndicator, ScrollView, Image, Pressable, Alert } from "react-native";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getRepairID, startRepairService, completeRepairService, rateRepairJob } from "@/services/repairs";
import { createRepairDownPaymentCheckout, createRepairFinalPaymentCheckout } from "@/services/paymongoApi";
import { logRepairItemsUsed } from "@/services/inventory";
import { getEcho, disconnectEcho } from "@/services/echo";
import DetailBackButton from "@/components/navigation/DetailBackButton";
import RatingModal from "@/components/RatingModal";
import StatusModal from "@/components/StatusModal";
import LogItemsUsedModal from "@/components/LogItemsUsedModal"
import SelectItemsToLogModal from "@/components/SelectItemsToLogModal"
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { Ionicons } from "@expo/vector-icons";

// Ordered to match the real lifecycle in RepairJobStatus — used to drive the tracker.
// Cancelled sits outside the sequence since it can happen at any point, not at the end of it.
const JOB_STEPS = [
  { key: "pending", label: "Pending" },
  { key: "confirmed", label: "Confirmed" },
  { key: "assigned", label: "Assigned" },
  { key: "in_progress", label: "In progress" },
  { key: "completed", label: "Completed" },
];

const serviceStatusColors: Record<string, { bg: string; text: string }> = {
  pending: { bg: "bg-amber-500/15", text: "text-amber-400" },
  assigned: { bg: "bg-indigo-500/15", text: "text-indigo-400" },
  in_progress: { bg: "bg-blue-500/15", text: "text-blue-400" },
  completed: { bg: "bg-emerald-500/15", text: "text-emerald-400" },
  cancelled: { bg: "bg-red-500/15", text: "text-red-400" },
};

const getServiceStyle = (status: string) =>
  serviceStatusColors[status] ?? { bg: "bg-neutral-500/15", text: "text-neutral-400" };

const getAssignedWorkerNames = (service: {
  workers?: { id?: number; name?: string }[] | null;
}) =>
  (service.workers ?? [])
    .map((worker) => worker.name?.trim())
    .filter((name): name is string => Boolean(name));

const isServiceAssignedToWorker = (
  service: { workers?: { id?: number }[] | null },
  workerId?: number
) => {
  if (!workerId) return false;
  return (service.workers ?? []).some((worker) => worker.id === workerId);
};

const formatCurrency = (value: number | string) =>
  Number(value || 0).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const invoiceStatusColors: Record<string, { bg: string; text: string }> = {
  unpaid: { bg: "bg-red-500/15", text: "text-red-400" },
  partially_paid: { bg: "bg-amber-500/15", text: "text-amber-400" },
  paid: { bg: "bg-emerald-500/15", text: "text-emerald-400" },
  pending: { bg: "bg-amber-500/15", text: "text-amber-400" },
};

const hasCustomerInfo = (info?: {
  first_name?: string | null;
  last_name?: string | null;
  email?: string | null;
  phone_number?: string | null;
} | null) =>
  !!info &&
  [info.first_name, info.last_name, info.email, info.phone_number].some(
    (value) => value !== null && value !== undefined && String(value).trim() !== ""
  );

const getInvoiceStyle = (status: string) =>
  invoiceStatusColors[status] ?? { bg: "bg-neutral-500/15", text: "text-neutral-400" };

function StatusTracker({ status }: { status: string }) {
  if (status === "cancelled") {
    return (
      <View className="flex-row items-center gap-2 bg-red-500/10 rounded-xl px-4 py-3 mt-3">
        <View className="w-2 h-2 rounded-full bg-red-500" />
        <Text className="text-red-400 font-medium text-sm">This repair was cancelled</Text>
      </View>
    );
  }

  const currentIndex = JOB_STEPS.findIndex((s) => s.key === status);

  return (
    <View className="mt-4">
      <View className="flex-row items-center">
        {JOB_STEPS.map((step, i) => {
          const isDone = i <= currentIndex;
          const isLast = i === JOB_STEPS.length - 1;
          return (
            <View key={step.key} className="flex-row items-center flex-1">
              <View
                className={`w-2.5 h-2.5 rounded-full ${isDone ? "bg-emerald-400" : "bg-neutral-700"
                  }`}
              />
              {!isLast && (
                <View
                  className={`flex-1 h-[1.5px] ${i < currentIndex ? "bg-emerald-400" : "bg-neutral-700"
                    }`}
                />
              )}
            </View>
          );
        })}
      </View>
      <View className="flex-row justify-between mt-2">
        {JOB_STEPS.map((step, i) => (
          <Text
            key={step.key}
            className={`text-[10px] font-medium ${i <= currentIndex ? "text-emerald-400" : "text-neutral-600"
              } ${i === 0 ? "text-left" : i === JOB_STEPS.length - 1 ? "text-right" : "text-center"}`}
            style={{ flex: i === 0 || i === JOB_STEPS.length - 1 ? undefined : 1 }}
          >
            {step.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

export default function RepairJobDetails() {
  const params = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const id = Number(params.id);
  const isWorker = user?.role === "worker";
  const workerId = user?.id;
  const [ratingModalVisible, setRatingModalVisible] = useState(false);
  const [ratingSuccessVisible, setRatingSuccessVisible] = useState(false);
  const [ratingModalKey, setRatingModalKey] = useState(0);

  // "Add more" (items already exist) — quantity-only against existing inventory_ids.
  const [logItemsServiceId, setLogItemsServiceId] = useState<number | null>(null);
  const [logItemsServiceName, setLogItemsServiceName] = useState<string>("");
  const [logItemsChosenItems, setLogItemsChosenItems] = useState<
    { inventoryId: number; name: string; unit?: string }[]
  >([]);

  // First-time log for a service with no items yet — needs the full picker.
  const [selectItemsServiceId, setSelectItemsServiceId] = useState<number | null>(null);
  const [selectItemsServiceName, setSelectItemsServiceName] = useState<string>("");

  const { data, isLoading, error } = useQuery({
    queryKey: ["repairJob", id],
    queryFn: () => getRepairID({ id }),
    enabled: !!id,
  });

  useEffect(() => {
    if (!id) return;

    let mounted = true;
    let repairChannel: { stopListening: (event: string) => void } | null = null;

    (async () => {
      try {
        const echo = await getEcho();
        if (!echo || !mounted) return;

        repairChannel = echo
          .channel(`repairs.${id}`)
          .listen(".status.changed", () => {
            console.log("Repair job status changed:", id);
            queryClient.invalidateQueries({ queryKey: ["repairJob", id] });
          });
      } catch (channelError) {
        console.warn("Repair job Echo channel failed:", channelError);
      }
    })();

    return () => {
      mounted = false;
      repairChannel?.stopListening(".status.changed");
    };
  }, [id, queryClient]);

  const downPaymentMutation = useMutation({
    mutationFn: () => createRepairDownPaymentCheckout(id),
    onSuccess: (checkoutData) => {
      if (checkoutData.checkout_url && checkoutData.checkout_session_id) {
        router.push({
          pathname: "/reservation/checkout",
          params: {
            url: checkoutData.checkout_url,
            checkoutSessionId: checkoutData.checkout_session_id,
            context: "repair",
            repairJobId: String(id),
          },
        });
        return;
      }
      Alert.alert("Gateway Error", "Could not initialize payment session.");
    },
    onError: (mutationError: any) => {
      const message =
        mutationError?.response?.data?.error ||
        "Unable to start down payment checkout.";
      Alert.alert("Payment Error", message);
    },
  });

  const finalPaymentMutation = useMutation({
    mutationFn: () => createRepairFinalPaymentCheckout(id),
    onSuccess: (checkoutData) => {
      if (checkoutData.checkout_url && checkoutData.checkout_session_id) {
        router.push({
          pathname: "/reservation/checkout",
          params: {
            url: checkoutData.checkout_url,
            checkoutSessionId: checkoutData.checkout_session_id,
            context: "repair",
            repairJobId: String(id),
          },
        });
        return;
      }
      Alert.alert("Gateway Error", "Could not initialize payment session.");
    },
    onError: (mutationError: any) => {
      const message =
        mutationError?.response?.data?.error ||
        "Unable to start final payment checkout.";
      Alert.alert("Payment Error", message);
    },
  });

  const startServiceMutation = useMutation({
    mutationFn: (repairJobServiceId: number) => startRepairService(id, repairJobServiceId),
    onSuccess: (updatedJob) => {
      queryClient.setQueryData(["repairJob", id], updatedJob);
      queryClient.invalidateQueries({ queryKey: ["worker-jobs"] });
      queryClient.invalidateQueries({ queryKey: ["worker-dashboard"] });
    },
    onError: (mutationError: any) => {
      const message =
        mutationError?.response?.data?.message ||
        mutationError?.response?.data?.errors?.status?.[0] ||
        "Unable to start this service.";
      Alert.alert("Couldn't start service", message);
    },
  });

  const completeServiceMutation = useMutation({
    mutationFn: (repairJobServiceId: number) => completeRepairService(id, repairJobServiceId),
    onSuccess: (updatedJob) => {
      queryClient.setQueryData(["repairJob", id], updatedJob);
      queryClient.invalidateQueries({ queryKey: ["worker-jobs"] });
      queryClient.invalidateQueries({ queryKey: ["worker-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["my-repairs"] });
    },
    onError: (mutationError: any) => {
      const message =
        mutationError?.response?.data?.message ||
        mutationError?.response?.data?.errors?.status?.[0] ||
        "Unable to complete this service.";
      Alert.alert("Couldn't complete service", message);
    },
  });

  const rateRepairMutation = useMutation({
    mutationFn: (payload: { rating: number; comment: string }) =>
      rateRepairJob({
        repair_id: id,
        rating: payload.rating,
        comment: payload.comment || null,
      }),
    onSuccess: (rating) => {
      queryClient.setQueryData(["repairJob", id], (current: any) =>
        current ? { ...current, rating } : current
      );
      queryClient.invalidateQueries({ queryKey: ["repairJob", id] });
      queryClient.invalidateQueries({ queryKey: ["my-repairs"] });
      setRatingModalVisible(false);
      setRatingModalKey((current) => current + 1);
      setRatingSuccessVisible(true);
    },
    onError: (mutationError: any) => {
      const message =
        mutationError?.response?.data?.message ||
        mutationError?.response?.data?.errors?.repair_id?.[0] ||
        mutationError?.response?.data?.errors?.rating?.[0] ||
        "Unable to submit your rating.";
      Alert.alert("Rating failed", message);
    },
  });

  const activeLogServiceId = logItemsServiceId ?? selectItemsServiceId;

  const logItemsMutation = useMutation({
    mutationFn: (payload: { notes: string; items: { inventory_id: number; quantity: number }[] }) =>
      logRepairItemsUsed({
        repair_job_id: id,
        repair_job_service_id: activeLogServiceId as number,
        notes: payload.notes || null,
        items: payload.items,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["repairJob", id] });
      queryClient.invalidateQueries({ queryKey: ["inventories"] });
      setLogItemsServiceId(null);
      setSelectItemsServiceId(null);
    },
    onError: (mutationError: any) => {
      const message =
        mutationError?.response?.data?.message ||
        mutationError?.response?.data?.errors?.items?.[0] ||
        "Unable to log materials for this service.";
      Alert.alert("Couldn't log materials", message);
    },
  });

  const serviceActionPending =
    startServiceMutation.isPending || completeServiceMutation.isPending;

  const inProgressServiceId = useMemo(() => {
    const inProgress = data?.services?.find(
      (service: any) => service.pivot?.status === "in_progress"
    );
    return inProgress?.pivot?.id ?? null;
  }, [data?.services]);

  const invoice = data?.invoice;
  const totalAmount = Number(invoice?.total_amount ?? 0);
  const amountDue = Number(invoice?.amount_due ?? 0);
  const downPaymentAmount = Math.round(totalAmount * 0.3 * 100) / 100;
  const isJobCompleted = data?.status === "completed";

  const canPayDownPayment =
    !isJobCompleted && invoice?.status === "unpaid" && totalAmount > 0;

  const canPayFullAmount =
    isJobCompleted && invoice?.status !== "paid" && amountDue > 0;

  const invoiceStyle = getInvoiceStyle(invoice?.status ?? "");
  const canRateRepair =
    !isWorker && data?.status === "completed" && !data?.rating;
  const existingRating = data?.rating;

  const customerInfo = data?.customer_information;
  const showCustomerInfo = hasCustomerInfo(customerInfo);
  const customerFullName = [customerInfo?.first_name, customerInfo?.last_name]
    .filter(Boolean)
    .join(" ")
    .trim();

  if (isLoading)
    return (
      <View className="flex-1 bg-black">
        <DetailBackButton variant="bar" title="Repair details" />
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#f59e0b" />
        </View>
      </View>
    );

  if (error)
    return (
      <View className="flex-1 bg-black">
        <DetailBackButton variant="bar" title="Repair details" />
        <View className="flex-1 items-center justify-center px-8">
          <Text className="text-white font-medium text-base mb-1">Couldn't load this repair</Text>
          <Text className="text-neutral-500 text-sm text-center">
            Something went wrong on our end. Pull back and try again.
          </Text>
        </View>
      </View>
    );

  if (!data) return null;

  return (
    <View className="flex-1 bg-black">
      <DetailBackButton
        variant="bar"
        title={`Repair #${data?.id}`}
        subtitle={data?.status.replace(/_/g, " ")}
        accentColor="#34d399"
      />
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 20, paddingBottom: 48 + insets.bottom }}
      >
        {/* Ticket header */}
        <View>
          <Text className="text-emerald-400 text-[11px] font-semibold tracking-[2px] uppercase mb-1">
            Repair ticket
          </Text>
          <Text className="text-white text-3xl font-bold tracking-tight">#{data?.id}</Text>
          <StatusTracker status={data?.status} />
        </View>

        {!isWorker && data?.status === "completed" ? (
          <View className="mt-6">
            {canRateRepair ? (
              <Pressable
                onPress={() => setRatingModalVisible(true)}
                className="bg-amber-500/15 border border-amber-400/40 rounded-2xl px-4 py-4 flex-row items-center justify-between"
              >
                <View className="flex-1 pr-3">
                  <Text className="text-amber-300 font-bold text-sm">Rate this repair</Text>
                  <Text className="text-neutral-500 text-xs mt-1">
                    Tell us how your completed repair went.
                  </Text>
                </View>
                <Ionicons name="star" size={22} color="#fbbf24" />
              </Pressable>
            ) : existingRating ? (
              <View className="bg-neutral-900/60 rounded-2xl border border-white/5 p-4">
                <Text className="text-neutral-500 text-[11px] font-semibold tracking-[2px] uppercase mb-2">
                  Your rating
                </Text>
                <View className="flex-row items-center gap-1 mb-2">
                  {Array.from({ length: 5 }, (_, index) => (
                    <Ionicons
                      key={index}
                      name={index < existingRating.rating ? "star" : "star-outline"}
                      size={18}
                      color={index < existingRating.rating ? "#fbbf24" : "#475569"}
                    />
                  ))}
                  <Text className="text-white font-semibold text-sm ml-2">
                    {existingRating.rating}/5
                  </Text>
                </View>
                {existingRating.comment ? (
                  <Text className="text-neutral-400 text-sm leading-5">
                    {existingRating.comment}
                  </Text>
                ) : null}
              </View>
            ) : null}
          </View>
        ) : null}
        {showCustomerInfo ? (
          <View className="bg-neutral-900/60 rounded-3xl border border-white/5 p-4 mt-4">
            <View className="flex-row items-center justify-between mb-2">
              <Text className="text-emerald-400 text-[11px] font-semibold tracking-[2px] uppercase">
                Customer information
              </Text>
              <View className="flex-row items-center gap-1.5 px-2 py-1 rounded-lg bg-indigo-500/15">
                <Ionicons name="person-outline" size={11} color="#818cf8" />
                <Text className="text-indigo-300 text-[10px] font-bold">Proxy booking</Text>
              </View>
            </View>
            {customerFullName ? (
              <Text className="text-white text-lg font-bold">{customerFullName}</Text>
            ) : null}
            {customerInfo?.email ? (
              <Text className="text-neutral-400 text-sm mt-1">{customerInfo.email}</Text>
            ) : null}
            {customerInfo?.phone_number ? (
              <Text className="text-neutral-400 text-sm mt-1">{customerInfo.phone_number}</Text>
            ) : null}
          </View>
        ) : null}
        {isWorker ? (
          <View className="bg-neutral-900/60 rounded-3xl border border-white/5 p-4 mt-6">
            <Text className="text-emerald-400 text-[11px] font-semibold tracking-[2px] uppercase mb-2">
              Customer
            </Text>
            <Text className="text-white text-lg font-bold">
              {data?.vehicle?.user?.name ?? "Unknown customer"}
            </Text>
            {data?.vehicle?.user?.email ? (
              <Text className="text-neutral-500 text-sm mt-1">{data.vehicle.user.email}</Text>
            ) : null}
          </View>
        ) : null}

        {/* Vehicle card */}
        <View className="bg-neutral-900/60 rounded-3xl border border-white/5 overflow-hidden mt-6">
          <Image
            source={{ uri: data?.vehicle.image_url }}
            className="w-full h-44"
            resizeMode="cover"
          />
          <View className="p-4">
            <Text className="text-white text-lg font-bold">
              {data?.vehicle.brand} {data?.vehicle.model}
            </Text>
            <View className="flex-row items-center gap-2 mt-3">
              <View className="bg-black border border-dashed border-white/15 px-3 py-1.5 rounded-lg">
                <Text className="text-emerald-400 text-xs font-semibold tracking-widest">
                  {data?.vehicle.plate_number}
                </Text>
              </View>
              <Text className="text-neutral-500 text-xs">{data?.vehicle.body_type}</Text>
            </View>
            <Text className="text-neutral-600 text-[11px] mt-3">
              Chassis {data?.vehicle.chassis_number}
            </Text>
          </View>
        </View>

        {/* Services */}
        <Text className="text-neutral-500 text-[11px] font-semibold tracking-[2px] uppercase mt-8 mb-3">
          Services
        </Text>
        <View className="gap-2">
          {data?.services?.map((service: any) => {
            const style = getServiceStyle(service.pivot.status);
            const assignedWorkers = getAssignedWorkerNames(service);
            const assignedToMe = isServiceAssignedToWorker(service, workerId);
            const canShowStartButton =
              isWorker &&
              assignedToMe &&
              ["assigned", "pending"].includes(service.pivot.status);
            const canShowCompleteButton =
              isWorker && assignedToMe && service.pivot.status === "in_progress";
            // Materials can be logged any time the service is assigned to this
            // worker — not gated to a specific status, per the request.
            const canLogItems = isWorker && assignedToMe;
            const anotherServiceInProgress =
              inProgressServiceId != null && inProgressServiceId !== service.pivot.id;
            const isStarting =
              startServiceMutation.isPending &&
              startServiceMutation.variables === service.pivot.id;
            const isCompleting =
              completeServiceMutation.isPending &&
              completeServiceMutation.variables === service.pivot.id;

            const repairJobService = data?.repair_job_services?.find(
              (rjs: any) => rjs.id === service.pivot.id
            );
            const hasItems = repairJobService?.items?.length > 0;

            return (
              <View
                key={service.id}
                className="bg-neutral-900/60 rounded-2xl border border-white/5 p-4"
              >
                <View className="flex-row justify-between items-start">
                  <View className="flex-1 pr-3">
                    <Text className="text-white font-medium text-[15px]">{service.name}</Text>
                    <Text className="text-neutral-500 text-xs mt-0.5">
                      {service.required_worker_type.name.replace("_", " ")}
                    </Text>
                    {assignedWorkers.length > 0 && (
                      <Text className="text-indigo-300 text-xs mt-1.5">
                        Assigned: {assignedWorkers.join(", ")}
                      </Text>
                    )}
                  </View>
                  <Text className="text-white font-semibold text-[15px]">
                    ₱{Number(service.pivot.actual_price).toLocaleString("en-PH", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </Text>
                </View>
                <View className={`self-start px-2 py-1 rounded-md mt-2 ${style.bg}`}>
                  <Text className={`text-[10px] font-semibold uppercase tracking-wide ${style.text}`}>
                    {service.pivot.status.replace("_", " ")}
                  </Text>
                </View>

                {hasItems && (
                  <View className="mt-4 pt-3 border-t border-white/5 gap-2">
                    <View className="flex-row items-center justify-between mb-1">
                      <Text className="text-neutral-500 text-[10px] font-semibold tracking-widest uppercase">
                        Chosen items
                      </Text>
                      {canLogItems && (
                        <Pressable
                          onPress={() => {
                            setLogItemsServiceId(service.pivot.id);
                            setLogItemsServiceName(service.name);
                            setLogItemsChosenItems(
                              (repairJobService?.items ?? []).map((it: any) => ({
                                inventoryId: it.inventory_id,
                                name: it.inventory?.item_name ?? "Unknown item",
                                unit: it.inventory?.unit,
                              }))
                            );
                          }}
                          className="flex-row items-center gap-1"
                        >
                          <Ionicons name="add-circle-outline" size={14} color="#34d399" />
                          <Text className="text-emerald-400 text-[11px] font-semibold">Add more</Text>
                        </Pressable>
                      )}
                    </View>
                    {repairJobService.items.map((item: any) => (
                      <View key={item.id} className="flex-row justify-between items-center bg-black/40 rounded-lg p-2.5">
                        <View className="flex-1 pr-3">
                          <Text className="text-neutral-300 text-xs font-medium">
                            {item.inventory?.item_name ?? "Unknown item"}
                          </Text>
                        </View>
                        <Text className="text-neutral-400 text-xs font-semibold">
                          ₱{formatCurrency(item.unit_price)}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}

                {canLogItems && !hasItems && (
                  <Pressable
                    onPress={() => {
                      setSelectItemsServiceId(service.pivot.id);
                      setSelectItemsServiceName(service.name);
                    }}
                    className="mt-3 py-3 rounded-xl items-center justify-center border border-dashed border-emerald-400/40 bg-emerald-500/10 flex-row gap-2"
                  >
                    <Ionicons name="cube-outline" size={16} color="#34d399" />
                    <Text className="text-emerald-400 text-sm font-bold">Log materials used</Text>
                  </Pressable>
                )}

                {canShowStartButton ? (
                  <Pressable
                    onPress={() => startServiceMutation.mutate(service.pivot.id)}
                    disabled={anotherServiceInProgress || serviceActionPending}
                    className={`mt-3 py-3 rounded-xl items-center justify-center ${anotherServiceInProgress || serviceActionPending
                      ? "bg-neutral-800"
                      : "bg-emerald-500"
                      }`}
                  >
                    {isStarting ? (
                      <ActivityIndicator color="#020617" />
                    ) : (
                      <Text
                        className={`text-sm font-bold ${anotherServiceInProgress ? "text-neutral-500" : "text-slate-950"
                          }`}
                      >
                        {anotherServiceInProgress
                          ? "Another service in progress"
                          : "Start work"}
                      </Text>
                    )}
                  </Pressable>
                ) : null}

                {canShowCompleteButton ? (
                  <Pressable
                    onPress={() => completeServiceMutation.mutate(service.pivot.id)}
                    disabled={serviceActionPending}
                    className={`mt-3 py-3 rounded-xl items-center justify-center border ${serviceActionPending
                      ? "bg-neutral-800 border-neutral-700"
                      : "bg-emerald-500/15 border-emerald-400"
                      }`}
                  >
                    {isCompleting ? (
                      <ActivityIndicator color="#34d399" />
                    ) : (
                      <Text
                        className={`text-sm font-bold ${serviceActionPending ? "text-neutral-500" : "text-emerald-400"
                          }`}
                      >
                        Mark complete
                      </Text>
                    )}
                  </Pressable>
                ) : null}
              </View>
            );
          })}
        </View>

        {/* Invoice */}
        {!isWorker ? (
          <>
            <Text className="text-neutral-500 text-[11px] font-semibold tracking-[2px] uppercase mt-8 mb-3">
              Invoice
            </Text>
            {invoice ? (
              <View className="bg-neutral-900/60 rounded-3xl border border-white/5 p-5">
                <View className="flex-row justify-between items-center mb-4">
                  <Text className="text-neutral-500 text-xs tracking-wide">
                    {invoice.invoice_number}
                  </Text>
                  <View className={`px-2.5 py-1 rounded-full ${invoiceStyle.bg}`}>
                    <Text
                      className={`text-[10px] font-semibold uppercase tracking-wide ${invoiceStyle.text}`}
                    >
                      {invoice.status.replace("_", " ")}
                    </Text>
                  </View>
                </View>

                {invoice.notes ? (
                  <Text className="text-neutral-500 text-xs leading-5 mb-4">
                    {invoice.notes}
                  </Text>
                ) : null}

                <View className="flex-row justify-between py-2 border-b border-white/5">
                  <Text className="text-neutral-400 text-sm">Labor</Text>
                  <Text className="text-neutral-200 text-sm">
                    ₱{formatCurrency(invoice.labor_cost)}
                  </Text>
                </View>

                <View className="flex-row justify-between py-2 border-b border-white/5">
                  <Text className="text-neutral-400 text-sm">Estimated total</Text>
                  <Text className="text-neutral-200 text-sm">
                    ₱{formatCurrency(invoice.total_amount)}
                  </Text>
                </View>

                <View className="flex-row justify-between py-2 border-b border-white/5">
                  <Text className="text-neutral-400 text-sm">Down payment (30%)</Text>
                  <Text className="text-amber-400 text-sm font-semibold">
                    ₱{formatCurrency(downPaymentAmount)}
                  </Text>
                </View>

                <View className="flex-row justify-between items-center pt-4 mt-1">
                  <Text className="text-white font-bold text-base">Amount due</Text>
                  <Text className="text-emerald-400 font-bold text-2xl">
                    ₱{formatCurrency(amountDue)}
                  </Text>
                </View>

                {canPayDownPayment ? (
                  <Pressable
                    onPress={() => downPaymentMutation.mutate()}
                    disabled={downPaymentMutation.isPending}
                    className="mt-5 bg-emerald-500 py-3.5 rounded-xl items-center justify-center"
                  >
                    {downPaymentMutation.isPending ? (
                      <ActivityIndicator color="#020617" />
                    ) : (
                      <Text className="text-sm font-bold text-slate-950">
                        Pay down payment (₱{formatCurrency(downPaymentAmount)})
                      </Text>
                    )}
                  </Pressable>
                ) : canPayFullAmount ? (
                  <Pressable
                    onPress={() => finalPaymentMutation.mutate()}
                    disabled={finalPaymentMutation.isPending}
                    className="mt-5 bg-emerald-500 py-3.5 rounded-xl items-center justify-center"
                  >
                    {finalPaymentMutation.isPending ? (
                      <ActivityIndicator color="#020617" />
                    ) : (
                      <Text className="text-sm font-bold text-slate-950">
                        Pay full amount (₱{formatCurrency(amountDue)})
                      </Text>
                    )}
                  </Pressable>
                ) : invoice.status === "partially_paid" && !isJobCompleted ? (
                  <View className="mt-5 bg-amber-500/10 border border-amber-500/20 rounded-xl px-4 py-3">
                    <Text className="text-amber-400 text-xs text-center">
                      Down payment received. Remaining balance: ₱{formatCurrency(amountDue)}
                    </Text>
                  </View>
                ) : null}
              </View>
            ) : (
              <View className="bg-neutral-900/60 rounded-3xl border border-white/5 p-5">
                <Text className="text-neutral-500 text-sm text-center">
                  No invoice has been generated for this repair job yet.
                </Text>
              </View>
            )}
          </>
        ) : null}
      </ScrollView>

      <RatingModal
        key={ratingModalKey}
        visible={ratingModalVisible}
        loading={rateRepairMutation.isPending}
        onClose={() => setRatingModalVisible(false)}
        onSubmit={(payload) => rateRepairMutation.mutate(payload)}
      />

      <StatusModal
        visible={ratingSuccessVisible}
        variant="success"
        title="Thanks for your feedback"
        message="Your rating has been submitted successfully."
        buttonLabel="Done"
        onDismiss={() => setRatingSuccessVisible(false)}
      />

      <LogItemsUsedModal
        visible={logItemsServiceId !== null}
        serviceName={logItemsServiceName}
        items={logItemsChosenItems}
        loading={logItemsMutation.isPending}
        onClose={() => setLogItemsServiceId(null)}
        onSubmit={(payload) => logItemsMutation.mutate(payload)}
      />

      <SelectItemsToLogModal
        visible={selectItemsServiceId !== null}
        serviceName={selectItemsServiceName}
        loading={logItemsMutation.isPending}
        onClose={() => setSelectItemsServiceId(null)}
        onSubmit={(payload) => logItemsMutation.mutate(payload)}
      />
    </View>
  );
}
