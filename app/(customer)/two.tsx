import { useState, useMemo } from "react";
import {
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Pressable,
  Image,
  Text,
  View,
  Modal,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import Animated, { FadeInDown } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { getMyRepairs } from "@/services/repairs";
import { RepairJob } from "@/types/repair";

const JOB_STEPS = ["pending", "confirmed", "assigned", "in_progress", "completed"];

const FILTER_OPTIONS = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "confirmed", label: "Confirmed" },
  { key: "assigned", label: "Assigned" },
  { key: "in_progress", label: "In Progress" },
  { key: "completed", label: "Completed" },
  { key: "cancelled", label: "Cancelled" },
];

const statusConfig: Record<
  string,
  { bg: string; text: string; dot: string; label: string }
> = {
  pending: {
    bg: "bg-amber-500/15",
    text: "text-amber-400",
    dot: "#fbbf24",
    label: "Pending",
  },
  confirmed: {
    bg: "bg-sky-500/15",
    text: "text-sky-400",
    dot: "#38bdf8",
    label: "Confirmed",
  },
  assigned: {
    bg: "bg-indigo-500/15",
    text: "text-indigo-400",
    dot: "#818cf8",
    label: "Assigned",
  },
  in_progress: {
    bg: "bg-blue-500/15",
    text: "text-blue-400",
    dot: "#60a5fa",
    label: "In Progress",
  },
  completed: {
    bg: "bg-emerald-500/15",
    text: "text-emerald-400",
    dot: "#34d399",
    label: "Completed",
  },
  cancelled: {
    bg: "bg-red-500/15",
    text: "text-red-400",
    dot: "#f87171",
    label: "Cancelled",
  },
};

const getStatus = (status: string) =>
  statusConfig[status] ?? {
    bg: "bg-neutral-500/15",
    text: "text-neutral-400",
    dot: "#a3a3a3",
    label: status.replace(/_/g, " "),
  };

const hasCustomerInfo = (info?: {
  first_name?: string | null;
  last_name?: string | null;
} | null) =>
  !!info &&
  [info.first_name, info.last_name].some(
    (value) => value !== null && value !== undefined && String(value).trim() !== ""
  );

const getCustomerFullName = (info?: {
  first_name?: string | null;
  last_name?: string | null;
} | null) =>
  [info?.first_name, info?.last_name].filter(Boolean).join(" ").trim();

function formatCurrency(value: number | string) {
  return Number(value || 0).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function MiniProgress({ status }: { status: string }) {
  if (status === "cancelled") {
    return (
      <View className="flex-row items-center gap-2 mt-3">
        <Ionicons name="close-circle" size={14} color="#f87171" />
        <Text className="text-red-400 text-xs font-medium">Repair cancelled</Text>
      </View>
    );
  }

  const currentIndex = JOB_STEPS.indexOf(status);

  return (
    <View className="mt-3">
      <View className="flex-row items-center">
        {JOB_STEPS.map((step, i) => {
          const isDone = i <= currentIndex;
          const isLast = i === JOB_STEPS.length - 1;
          return (
            <View key={step} className="flex-row items-center flex-1">
              <View
                className={`w-2 h-2 rounded-full ${isDone ? "bg-emerald-400" : "bg-neutral-700"}`}
              />
              {!isLast && (
                <View
                  className={`flex-1 h-0.5 mx-0.5 ${i < currentIndex ? "bg-emerald-400" : "bg-neutral-800"}`}
                />
              )}
            </View>
          );
        })}
      </View>
      <Text className="text-neutral-500 text-[10px] mt-1.5">
        Step {Math.max(currentIndex + 1, 1)} of {JOB_STEPS.length}
      </Text>
    </View>
  );
}

function StatPill({
  label,
  value,
  accent,
}: {
  label: string;
  value: number;
  accent: string;
}) {
  return (
    <View
      className="flex-1 rounded-2xl border border-white/6 bg-neutral-900/80 p-3.5"
      style={{ borderColor: "rgba(255,255,255,0.06)" }}
    >
      <Text className="text-2xl font-bold" style={{ color: accent }}>
        {value}
      </Text>
      <Text className="text-neutral-500 text-[11px] mt-0.5">{label}</Text>
    </View>
  );
}

function FilterChip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className={`px-3.5 py-2 rounded-full mr-2 border ${active
        ? "bg-emerald-400 border-emerald-400"
        : "bg-neutral-900/80 border-white/6"
        }`}
      style={!active ? { borderColor: "rgba(255,255,255,0.06)" } : undefined}
    >
      <Text
        className={`text-xs font-bold ${active ? "text-black" : "text-neutral-400"}`}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function RepairCard({
  item,
  index,
  onPress,
}: {
  item: RepairJob;
  index: number;
  onPress: () => void;
}) {
  const status = getStatus(item.status);
  const serviceCount = item.services?.length ?? 0;
  const invoiceStatus = item.invoice?.status?.replace(/_/g, " ");
  const isProxyBooking = hasCustomerInfo(item.customer_information);
  const customerName = getCustomerFullName(item.customer_information);

  return (
    <Animated.View entering={FadeInDown.delay(index * 60).springify()}>
      <Pressable
        onPress={onPress}
        className="mb-4 rounded-3xl overflow-hidden border border-white/6 bg-neutral-900/70 active:opacity-95"
        style={{ borderColor: "rgba(255,255,255,0.06)" }}
      >
        <View className="flex-row">
          {item.vehicle?.image_url ? (
            <Image
              source={{ uri: item.vehicle.image_url }}
              className="w-28 h-full min-h-[148px]"
              resizeMode="cover"
            />
          ) : (
            <View className="w-28 min-h-[148px] bg-neutral-800 items-center justify-center">
              <Ionicons name="car-sport" size={28} color="#525252" />
            </View>
          )}

          <View className="flex-1 p-4">
            <View className="flex-row items-start justify-between gap-2 mb-1">
              <View className="px-2 py-0.5 rounded-md bg-neutral-800/80">
                <Text className="text-neutral-400 text-[10px] font-bold">
                  #{item.id}
                </Text>
              </View>
              <View className={`px-2 py-1 rounded-full flex-row items-center gap-1.5 ${status.bg}`}>
                <View
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: status.dot }}
                />
                <Text className={`text-[10px] font-bold uppercase ${status.text}`}>
                  {status.label}
                </Text>
              </View>
            </View>

            <Text className="text-white text-base font-bold mt-1" numberOfLines={1}>
              {item.vehicle.brand} {item.vehicle.model}
            </Text>
            <Text className="text-neutral-500 text-xs font-mono mt-0.5">
              {item.vehicle.plate_number}
            </Text>

            {isProxyBooking ? (
              <View className="flex-row items-center gap-1.5 mt-2 self-start px-2 py-1 rounded-lg bg-indigo-500/15">
                <Ionicons name="person-outline" size={11} color="#818cf8" />
                <Text className="text-indigo-300 text-[10px] font-bold">
                  Proxy booking{customerName ? ` · ${customerName}` : ""}
                </Text>
              </View>
            ) : null}

            <MiniProgress status={item.status} />

            {item.status === "completed" && (
              item.rating ? (
                <View className="flex-row items-center gap-1 mt-2.5">
                  {Array.from({ length: 5 }, (_, idx) => (
                    <Ionicons
                      key={idx}
                      name={idx < item.rating!.rating ? "star" : "star-outline"}
                      size={13}
                      color={idx < item.rating!.rating ? "#fbbf24" : "#475569"}
                    />
                  ))}
                  <Text className="text-amber-400 text-[11px] font-bold ml-1.5">
                    {item.rating.rating}/5
                  </Text>
                </View>
              ) : (
                <View className="flex-row items-center gap-1.5 mt-2.5 self-start px-2 py-0.5 rounded bg-neutral-800/60">
                  <Ionicons name="star-outline" size={11} color="#a3a3a3" />
                  <Text className="text-neutral-400 text-[10px] font-bold uppercase">Not rated yet</Text>
                </View>
              )
            )}
          </View>
        </View>

        <View className="px-4 pb-4 pt-0">
          <View className="flex-row flex-wrap gap-2 mt-1 mb-3">
            <View className="flex-row items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-neutral-800/80">
              <Ionicons name="construct-outline" size={12} color="#a3a3a3" />
              <Text className="text-neutral-300 text-xs">
                {serviceCount} service{serviceCount !== 1 ? "s" : ""}
              </Text>
            </View>
            {invoiceStatus ? (
              <View className="flex-row items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-neutral-800/80">
                <Ionicons name="receipt-outline" size={12} color="#a3a3a3" />
                <Text className="text-neutral-300 text-xs capitalize">
                  Invoice: {invoiceStatus}
                </Text>
              </View>
            ) : null}
            {item.vehicle.body_type ? (
              <View className="flex-row items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-neutral-800/80">
                <Ionicons name="shapes-outline" size={12} color="#a3a3a3" />
                <Text className="text-neutral-300 text-xs capitalize">
                  {item.vehicle.body_type}
                </Text>
              </View>
            ) : null}
          </View>

          <View className="flex-row items-center justify-between pt-3 border-t border-white/6">
            <View>
              <Text className="text-neutral-600 text-[10px] uppercase font-semibold mb-0.5">
                Estimated total
              </Text>
              <Text className="text-emerald-400 text-lg font-bold">
                ₱{formatCurrency(item.total_estimated_cost)}
              </Text>
            </View>
            <View className="flex-row items-center gap-1 bg-emerald-400 px-4 py-2.5 rounded-xl">
              <Text className="text-black text-xs font-bold">Details</Text>
              <Ionicons name="chevron-forward" size={14} color="#000" />
            </View>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

export default function TabTwoScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [bookingModalVisible, setBookingModalVisible] = useState(false);

  const handleBookingChoice = (bookingFor: "self" | "other") => {
    setBookingModalVisible(false);
    router.push({
      pathname: "/repair-jobs/book-repair",
      params: { bookingFor },
    });
  };

  const {
    data: repairs = [],
    isLoading,
    isError,
    refetch,
  } = useQuery<RepairJob[]>({
    queryKey: ["my-repairs"],
    queryFn: () => getMyRepairs(),
  });

  const stats = useMemo(() => {
    const active = repairs.filter((r) =>
      ["pending", "confirmed", "assigned", "in_progress"].includes(r.status)
    ).length;
    const completed = repairs.filter((r) => r.status === "completed").length;
    return { total: repairs.length, active, completed };
  }, [repairs]);

  const filteredRepairs = useMemo(() => {
    if (statusFilter === "all") return repairs;
    return repairs.filter((r) => r.status === statusFilter);
  }, [repairs, statusFilter]);

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  if (isLoading) {
    return (
      <View
        className="flex-1 items-center justify-center bg-black"
        style={{ paddingTop: insets.top }}
      >
        <ActivityIndicator size="large" color="#f59e0b" />
        <Text className="text-neutral-500 text-sm mt-3">Loading your repairs...</Text>
      </View>
    );
  }

  if (isError) {
    return (
      <View
        className="flex-1 items-center justify-center bg-black px-8"
        style={{ paddingTop: insets.top }}
      >
        <View className="w-14 h-14 rounded-2xl bg-neutral-900 items-center justify-center mb-4">
          <Ionicons name="cloud-offline-outline" size={28} color="#737373" />
        </View>
        <Text className="text-white text-base font-semibold mb-1">
          Couldn't load your repairs
        </Text>
        <Text className="text-neutral-500 text-sm text-center mb-5">
          Check your connection and try again.
        </Text>
        <Pressable
          onPress={() => refetch()}
          className="bg-amber-400 px-5 py-2.5 rounded-xl"
        >
          <Text className="text-black font-bold text-sm">Retry</Text>
        </Pressable>
      </View>
    );
  }

  const listHeader = (
    <View className="mb-2">
      <View className="flex-row justify-between items-start mb-5">
        <View className="flex-1 pr-3">
          <Text className="text-emerald-400 text-[11px] font-semibold tracking-[2px] uppercase mb-1">
            Workshop
          </Text>
          <Text className="text-white text-2xl font-bold tracking-tight">
            My Repairs
          </Text>
          <Text className="text-neutral-500 text-sm mt-1">
            Track progress, invoices, and service updates.
          </Text>
        </View>
        <Pressable
          onPress={() => setBookingModalVisible(true)}
          className="flex-row items-center gap-1.5 bg-emerald-400 px-4 py-2.5 rounded-xl active:opacity-90"
        >
          <Ionicons name="add" size={18} color="#000" />
          <Text className="text-black font-bold text-sm">Book</Text>
        </Pressable>
      </View>

      {repairs.length > 0 && (
        <>
          <View className="flex-row gap-3 mb-5">
            <StatPill label="Total jobs" value={stats.total} accent="#fbbf24" />
            <StatPill label="Active" value={stats.active} accent="#38bdf8" />
            <StatPill label="Completed" value={stats.completed} accent="#34d399" />
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingRight: 8 }}
            className="mb-5 -mx-0"
          >
            {FILTER_OPTIONS.map((option) => (
              <FilterChip
                key={option.key}
                label={option.label}
                active={statusFilter === option.key}
                onPress={() => setStatusFilter(option.key)}
              />
            ))}
          </ScrollView>
        </>
      )}
    </View>
  );

  return (
    <View className="flex-1 bg-black" style={{ paddingTop: insets.top }}>
      <FlatList
        data={filteredRepairs}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item, index }) => (
          <RepairCard
            item={item}
            index={index}
            onPress={() => router.push(`/repair-jobs/${item.id}`)}
          />
        )}
        ListHeaderComponent={listHeader}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingBottom: 28,
          flexGrow: filteredRepairs.length === 0 ? 1 : undefined,
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#f59e0b"
          />
        }
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View className="flex-1 items-center justify-center px-4 py-16 rounded-3xl border border-white/6 bg-neutral-900/40">
            <LinearGradient
              colors={["#422006", "#1c1917"]}
              style={{
                width: 72,
                height: 72,
                borderRadius: 20,
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 16,
              }}
            >
              <Ionicons
                name={repairs.length === 0 ? "construct" : "filter-outline"}
                size={32}
                color="#fbbf24"
              />
            </LinearGradient>
            <Text className="text-white text-lg font-bold mb-1.5">
              {repairs.length === 0 ? "No repairs yet" : "No matching repairs"}
            </Text>
            <Text className="text-neutral-500 text-sm text-center mb-6 leading-5">
              {repairs.length === 0
                ? "Book your first vehicle repair or maintenance to get started."
                : "Try a different status filter to see more repairs."}
            </Text>
            {repairs.length === 0 ? (
              <Pressable
                onPress={() => router.push("/repair-jobs/book-repair")}
                className="flex-row items-center gap-2 bg-emerald-400 py-3 px-6 rounded-xl"
              >
                <Ionicons name="calendar-outline" size={18} color="#000" />
                <Text className="text-black font-bold text-sm">Book a repair</Text>
              </Pressable>
            ) : (
              <Pressable
                onPress={() => setStatusFilter("all")}
                className="flex-row items-center gap-2 bg-neutral-800 py-3 px-6 rounded-xl"
              >
                <Ionicons name="refresh-outline" size={18} color="#fff" />
                <Text className="text-white font-bold text-sm">Clear filter</Text>
              </Pressable>
            )}
          </View>
        }
      />
      <Modal
        visible={bookingModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setBookingModalVisible(false)}
      >
        <View className="flex-1 bg-black/80 items-center justify-center px-6">
          <View className="w-full bg-neutral-900 rounded-3xl border border-white/10 p-6">
            <Text className="text-white text-xl font-bold mb-1 text-center">
              Who is this repair for?
            </Text>
            <Text className="text-neutral-500 text-sm text-center mb-6">
              Let us know who we should contact about this booking.
            </Text>

            <TouchableOpacity
              onPress={() => handleBookingChoice("self")}
              className="bg-emerald-400 p-4 rounded-2xl items-center mb-3"
            >
              <Text className="text-black font-bold text-base">
                Book for myself
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleBookingChoice("other")}
              className="bg-neutral-800 border border-white/10 p-4 rounded-2xl items-center mb-3"
            >
              <Text className="text-white font-bold text-base">
                Book for someone else
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setBookingModalVisible(false)}
              className="p-3 items-center"
            >
              <Text className="text-neutral-500 text-sm">Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}