import { useMemo, useState } from "react";
import {
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Pressable,
  Image,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import Animated, { FadeInDown } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { getCustomerBookings } from "@/services/bookings";
import type { Booking } from "@/types/booking";

const statusConfig: Record<
  string,
  { accent: string; bg: string; text: string; label: string; icon: keyof typeof Ionicons.glyphMap }
> = {
  pending_payment: {
    accent: "#fbbf24",
    bg: "bg-amber-500/15",
    text: "text-amber-400",
    label: "Pending Payment",
    icon: "time-outline",
  },
  confirmed: {
    accent: "#38bdf8",
    bg: "bg-sky-500/15",
    text: "text-sky-400",
    label: "Confirmed",
    icon: "checkmark-circle-outline",
  },
  expired: {
    accent: "#a3a3a3",
    bg: "bg-neutral-500/15",
    text: "text-neutral-400",
    label: "Expired",
    icon: "hourglass-outline",
  },
  cancelled: {
    accent: "#f87171",
    bg: "bg-red-500/15",
    text: "text-red-400",
    label: "Cancelled",
    icon: "close-circle-outline",
  },
};

const getStatus = (status: string) =>
  statusConfig[status] ?? {
    accent: "#a78bfa",
    bg: "bg-violet-500/15",
    text: "text-violet-400",
    label: status.replace(/_/g, " "),
    icon: "help-circle-outline" as const,
  };

function formatCurrency(value: number | string) {
  return Number(value || 0).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatDate(dateStr?: string | null) {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatExpiry(dateStr?: string | null) {
  if (!dateStr) return "No expiry set";
  const expires = new Date(dateStr);
  const now = new Date();
  const diffMs = expires.getTime() - now.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays < 0) return `Expired ${formatDate(dateStr)}`;
  if (diffDays === 0) return "Expires today";
  if (diffDays === 1) return "Expires tomorrow";
  return `Expires in ${diffDays} days`;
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

function BookingCard({
  item,
  index,
  onPress,
}: {
  item: Booking;
  index: number;
  onPress: () => void;
}) {
  const status = getStatus(item.status);
  const vehicle = item.vehicle;

  return (
    <Animated.View entering={FadeInDown.delay(index * 60).springify()}>
      <Pressable
        onPress={onPress}
        className="mb-4 rounded-3xl overflow-hidden active:opacity-95"
        style={{
          borderWidth: 1,
          borderColor: "rgba(255,255,255,0.06)",
          backgroundColor: "rgba(23,23,23,0.85)",
        }}
      >
        {/* Accent strip + header row — distinct from repair's side thumbnail layout */}
        <View className="flex-row">
          <View style={{ width: 4, backgroundColor: status.accent }} />
          <View className="flex-1">
            {/* Compact banner */}
            <View className="relative h-32">
              {vehicle?.image_url ? (
                <Image
                  source={{ uri: vehicle.image_url }}
                  className="w-full h-full"
                  resizeMode="cover"
                />
              ) : (
                <View className="w-full h-full bg-neutral-800 items-center justify-center">
                  <Ionicons name="car-outline" size={32} color="#525252" />
                </View>
              )}
              <LinearGradient
                colors={["transparent", "rgba(0,0,0,0.9)"]}
                style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  bottom: 0,
                  height: 80,
                }}
              />
              <View className="absolute top-3 left-3 right-3 flex-row justify-between items-start">
                <View className="px-2.5 py-1 rounded-lg bg-black/60 border border-white/10">
                  <Text className="text-white text-[10px] font-bold">
                    Booking #{item.id}
                  </Text>
                </View>
                <View className={`flex-row items-center gap-1.5 px-2.5 py-1 rounded-full ${status.bg}`}>
                  <Ionicons name={status.icon} size={12} color={status.accent} />
                  <Text className={`text-[10px] font-bold ${status.text}`}>
                    {status.label}
                  </Text>
                </View>
              </View>
              <View className="absolute bottom-3 left-3 right-3">
                <Text className="text-white text-lg font-bold" numberOfLines={1}>
                  {vehicle?.brand} {vehicle?.model}
                </Text>
                <Text className="text-neutral-400 text-xs font-mono mt-0.5">
                  {vehicle?.plate_number ?? "—"}
                </Text>
              </View>
            </View>

            {/* Body */}
            <View className="p-4 gap-3">
              <View className="flex-row gap-3">
                <View
                  className="flex-1 rounded-xl p-3 border border-emerald-500/20"
                  style={{ backgroundColor: "rgba(82, 250, 76, 0.36)" }}
                >
                  <Text className="text-emerald-300/70 text-[10px] uppercase font-semibold mb-1">
                    Reservation fee
                  </Text>
                  <Text className="text-emerald-300 text-lg font-bold">
                    ₱{formatCurrency(item.reservation_fee)}
                  </Text>
                </View>
                <View className="flex-1 rounded-xl p-3 bg-neutral-950/60 border border-white/6">
                  <Text className="text-neutral-500 text-[10px] uppercase font-semibold mb-1">
                    Booked on
                  </Text>
                  <Text className="text-neutral-200 text-sm font-semibold">
                    {formatDate(item.created_at)}
                  </Text>
                  <Text className="text-neutral-500 text-[10px] mt-1">
                    {formatExpiry(item.expires_at)}
                  </Text>
                </View>
              </View>

              <View className="flex-row flex-wrap gap-2">
                {vehicle?.body_type ? (
                  <View className="flex-row items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-neutral-800/80">
                    <Ionicons name="shapes-outline" size={12} color="#a3a3a3" />
                    <Text className="text-neutral-300 text-xs capitalize">
                      {vehicle.body_type}
                    </Text>
                  </View>
                ) : null}
                {vehicle?.transmission ? (
                  <View className="flex-row items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-neutral-800/80">
                    <Ionicons name="settings-outline" size={12} color="#a3a3a3" />
                    <Text className="text-neutral-300 text-xs capitalize">
                      {vehicle.transmission}
                    </Text>
                  </View>
                ) : null}
                {item.government_id_path ? (
                  <View className="flex-row items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-neutral-800/80">
                    <Ionicons name="id-card-outline" size={12} color="#a3a3a3" />
                    <Text className="text-neutral-300 text-xs">ID submitted</Text>
                  </View>
                ) : null}
              </View>

              <View className="flex-row items-center justify-between pt-3 border-t border-white/6">
                <Text className="text-neutral-500 text-xs">View vehicle details</Text>
                <View className="flex-row items-center gap-1 bg-emerald-500 px-4 py-2.5 rounded-xl">
                  <Text className="text-white text-xs font-bold">Open</Text>
                  <Ionicons name="arrow-forward" size={14} color="#fff" />
                </View>
              </View>
            </View>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

export default function BookingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);

  const {
    data: bookings = [],
    isLoading,
    isError,
    refetch,
  } = useQuery<Booking[]>({
    queryKey: ["my-bookings"],
    queryFn: getCustomerBookings,
  });

  const stats = useMemo(() => {
    const confirmed = bookings.filter((b) => b.status === "confirmed").length;
    const pending = bookings.filter((b) => b.status === "pending_payment").length;
    return { total: bookings.length, confirmed, pending };
  }, [bookings]);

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
        <ActivityIndicator size="large" color="#a78bfa" />
        <Text className="text-neutral-500 text-sm mt-3">Loading your bookings...</Text>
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
          Couldn't load bookings
        </Text>
        <Text className="text-neutral-500 text-sm text-center mb-5">
          Check your connection and try again.
        </Text>
        <Pressable onPress={() => refetch()} className="bg-emerald-500 px-5 py-2.5 rounded-xl">
          <Text className="text-white font-bold text-sm">Retry</Text>
        </Pressable>
      </View>
    );
  }

  const listHeader = (
    <View className="mb-2">
      <View className="flex-row justify-between items-start mb-5">
        <View className="flex-1 pr-3">
          <Text className="text-emerald-400 text-[11px] font-semibold tracking-[2px] uppercase mb-1">
            Reservations
          </Text>
          <Text className="text-white text-2xl font-bold tracking-tight">
            My Bookings
          </Text>
          <Text className="text-neutral-500 text-sm mt-1">
            Vehicle holds, reservation fees, and expiry dates.
          </Text>
        </View>
        <Pressable
          onPress={() => router.push("/(customer)")}
          className="flex-row items-center gap-1.5 bg-emerald-500 px-4 py-2.5 rounded-xl active:opacity-90"
        >
          <Ionicons name="search" size={16} color="#fff" />
          <Text className="text-white font-bold text-sm">Browse</Text>
        </Pressable>
      </View>

      {bookings.length > 0 && (
        <View className="flex-row gap-3 mb-5">
          <StatPill label="Total" value={stats.total} accent="#a78bfa" />
          <StatPill label="Confirmed" value={stats.confirmed} accent="#38bdf8" />
          <StatPill label="Pending" value={stats.pending} accent="#fbbf24" />
        </View>
      )}
    </View>
  );

  return (
    <View className="flex-1 bg-black" style={{ paddingTop: insets.top }}>
      <FlatList
        data={bookings}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item, index }) => (
          <BookingCard
            item={item}
            index={index}
            onPress={() =>
              router.push({
                pathname: "/vehicle/[id]",
                params: { id: String(item.vehicle_id) },
              })
            }
          />
        )}
        ListHeaderComponent={listHeader}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingBottom: 28,
          flexGrow: bookings.length === 0 ? 1 : undefined,
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#a78bfa"
          />
        }
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View className="flex-1 items-center justify-center px-4 py-16 rounded-3xl border border-white/6 bg-neutral-900/40">
            <LinearGradient
              colors={["#4c1d95", "#1c1917"]}
              style={{
                width: 72,
                height: 72,
                borderRadius: 20,
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 16,
              }}
            >
              <Ionicons name="calendar" size={32} color="#c4b5fd" />
            </LinearGradient>
            <Text className="text-white text-lg font-bold mb-1.5">No bookings yet</Text>
            <Text className="text-neutral-500 text-sm text-center mb-6 leading-5">
              Reserve a vehicle from the showroom to see your holds here.
            </Text>
            <Pressable
              onPress={() => router.push("/(customer)")}
              className="flex-row items-center gap-2 bg-emerald-500 py-3 px-6 rounded-xl"
            >
              <Ionicons name="car-sport-outline" size={18} color="#fff" />
              <Text className="text-white font-bold text-sm">Browse vehicles</Text>
            </Pressable>
          </View>
        }
      />
    </View>
  );
}
