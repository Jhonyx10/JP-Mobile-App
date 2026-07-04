import { useLocalSearchParams, useRouter } from "expo-router";
import { Text, View, ActivityIndicator, ScrollView, Image, Pressable, Alert } from "react-native";
import { useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getRepairID } from "@/services/repairs";
import { createRepairDownPaymentCheckout } from "@/services/paymongoApi";
import { getEcho, disconnectEcho } from "@/services/echo";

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
  workers?: { name?: string }[] | null;
}) =>
  (service.workers ?? [])
    .map((worker) => worker.name?.trim())
    .filter((name): name is string => Boolean(name));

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
                className={`w-2.5 h-2.5 rounded-full ${
                  isDone ? "bg-emerald-400" : "bg-neutral-700"
                }`}
              />
              {!isLast && (
                <View
                  className={`flex-1 h-[1.5px] ${
                    i < currentIndex ? "bg-emerald-400" : "bg-neutral-700"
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
            className={`text-[10px] font-medium ${
              i <= currentIndex ? "text-emerald-400" : "text-neutral-600"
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
  const id = Number(params.id);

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

  const invoice = data?.invoice;
  const totalAmount = Number(invoice?.total_amount ?? 0);
  const amountDue = Number(invoice?.amount_due ?? 0);
  const downPaymentAmount = Math.round(totalAmount * 0.3 * 100) / 100;
  const canPayDownPayment = invoice?.status === "unpaid" && totalAmount > 0;
  const invoiceStyle = getInvoiceStyle(invoice?.status ?? "");

  if (isLoading)
    return (
      <View className="flex-1 items-center justify-center bg-black">
        <ActivityIndicator size="large" color="#f59e0b" />
      </View>
    );

  if (error)
    return (
      <View className="flex-1 items-center justify-center bg-black px-8">
        <Text className="text-white font-medium text-base mb-1">Couldn't load this repair</Text>
        <Text className="text-neutral-500 text-sm text-center">
          Something went wrong on our end. Pull back and try again.
        </Text>
      </View>
    );

  if (!data) return null;

  return (
    <ScrollView className="flex-1 bg-black" contentContainerStyle={{ padding: 20, paddingBottom: 48 }}>
      {/* Ticket header */}
      <View>
        <Text className="text-emerald-400 text-[11px] font-semibold tracking-[2px] uppercase mb-1">
          Repair ticket
        </Text>
        <Text className="text-white text-3xl font-bold tracking-tight">#{data.id}</Text>
        <StatusTracker status={data.status} />
      </View>

      {/* Vehicle card */}
      <View className="bg-neutral-900/60 rounded-3xl border border-white/5 overflow-hidden mt-6">
        <Image
          source={{ uri: data.vehicle.image_url }}
          className="w-full h-44"
          resizeMode="cover"
        />
        <View className="p-4">
          <Text className="text-white text-lg font-bold">
            {data.vehicle.brand} {data.vehicle.model}
          </Text>
          <View className="flex-row items-center gap-2 mt-3">
            <View className="bg-black border border-dashed border-white/15 px-3 py-1.5 rounded-lg">
              <Text className="text-emerald-400 text-xs font-semibold tracking-widest">
                {data.vehicle.plate_number}
              </Text>
            </View>
            <Text className="text-neutral-500 text-xs">{data.vehicle.body_type}</Text>
          </View>
          <Text className="text-neutral-600 text-[11px] mt-3">
            Chassis {data.vehicle.chassis_number}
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
            </View>
          );
        })}
      </View>

      {/* Invoice */}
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
          ) : invoice.status === "partially_paid" ? (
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
    </ScrollView>
  );
}