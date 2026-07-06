import { useMemo, useState } from "react";
import {
  Text,
  View,
  ScrollView,
  Pressable,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { useRouter } from "expo-router";
import Animated, { FadeInDown } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/context/AuthContext";
import { logoutUser } from "@/services/auth";
import { getMyRepairs } from "@/services/repairs";
import { getCustomerBookings } from "@/services/bookings";
import ConfirmModal from "@/components/ConfirmModal";
import StatusModal from "@/components/StatusModal";

function getInitials(name?: string) {
  if (!name?.trim()) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatMemberSince(dateStr?: string | null) {
  if (!dateStr) return "Member";
  return `Member since ${new Date(dateStr).toLocaleDateString("en-PH", {
    month: "long",
    year: "numeric",
  })}`;
}

function formatRole(role?: string) {
  if (!role) return "Customer";
  return role.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

type MenuItem = {
  id: string;
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  subtitle: string;
  accent: string;
  onPress: () => void;
};

function StatCard({
  label,
  value,
  accent,
  icon,
}: {
  label: string;
  value: number;
  accent: string;
  icon: keyof typeof Ionicons.glyphMap;
}) {
  return (
    <View className="flex-1 rounded-2xl border border-white/6 bg-neutral-900/70 p-4">
      <View
        className="w-9 h-9 rounded-xl items-center justify-center mb-3"
        style={{ backgroundColor: `${accent}22` }}
      >
        <Ionicons name={icon} size={18} color={accent} />
      </View>
      <Text className="text-white text-2xl font-bold">{value}</Text>
      <Text className="text-neutral-500 text-xs mt-0.5">{label}</Text>
    </View>
  );
}

function MenuRow({ item }: { item: MenuItem }) {
  return (
    <Pressable
      onPress={item.onPress}
      className="flex-row items-center gap-3 py-3.5 active:opacity-80"
    >
      <View
        className="w-10 h-10 rounded-xl items-center justify-center"
        style={{ backgroundColor: `${item.accent}18` }}
      >
        <Ionicons name={item.icon} size={20} color={item.accent} />
      </View>
      <View className="flex-1 min-w-0">
        <Text className="text-white text-[15px] font-semibold">{item.label}</Text>
        <Text className="text-neutral-500 text-xs mt-0.5" numberOfLines={1}>
          {item.subtitle}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color="#525252" />
    </Pressable>
  );
}

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}) {
  return (
    <View className="flex-row items-center gap-3 py-3 border-b border-white/5">
      <Ionicons name={icon} size={18} color="#737373" />
      <View className="flex-1">
        <Text className="text-neutral-500 text-[11px] uppercase tracking-wide font-semibold">
          {label}
        </Text>
        <Text className="text-white text-sm font-medium mt-0.5">{value}</Text>
      </View>
    </View>
  );
}

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { user, signOut } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [signOutModalVisible, setSignOutModalVisible] = useState(false);
  const [errorModalVisible, setErrorModalVisible] = useState(false);

  const {
    data: repairs = [],
    isLoading: repairsLoading,
    refetch: refetchRepairs,
  } = useQuery({
    queryKey: ["my-repairs"],
    queryFn: () => getMyRepairs(),
  });

  const {
    data: bookings = [],
    isLoading: bookingsLoading,
    refetch: refetchBookings,
  } = useQuery({
    queryKey: ["my-bookings"],
    queryFn: getCustomerBookings,
  });

  const stats = useMemo(() => {
    const activeRepairs = repairs.filter(
      (job) => !["completed", "cancelled"].includes(job.status)
    ).length;
    const activeBookings = bookings.filter((b) =>
      ["pending_payment", "confirmed"].includes(b.status)
    ).length;

    return {
      repairs: repairs.length,
      activeRepairs,
      bookings: bookings.length,
      activeBookings,
    };
  }, [repairs, bookings]);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refetchRepairs(), refetchBookings()]);
    setRefreshing(false);
  };

  const handleLogout = () => {
    setSignOutModalVisible(true);
  };

  const confirmLogout = async () => {
    try {
      setLoggingOut(true);
      await logoutUser();
      await signOut();
      queryClient.clear();
      setSignOutModalVisible(false);
      router.replace("/login");
    } catch {
      setSignOutModalVisible(false);
      setErrorModalVisible(true);
    } finally {
      setLoggingOut(false);
    }
  };

  const menuItems: MenuItem[] = [
    {
      id: "repairs",
      icon: "construct-outline",
      label: "My repairs",
      subtitle: `${stats.activeRepairs} active · ${stats.repairs} total`,
      accent: "#fbbf24",
      onPress: () => router.push("/(customer)/two"),
    },
    {
      id: "bookings",
      icon: "calendar-outline",
      label: "My bookings",
      subtitle: `${stats.activeBookings} active · ${stats.bookings} total`,
      accent: "#a78bfa",
      onPress: () => router.push("/(customer)/booking"),
    },
    {
      id: "book-repair",
      icon: "add-circle-outline",
      label: "Book a repair",
      subtitle: "Register a vehicle and choose services",
      accent: "#34d399",
      onPress: () => router.push("/repair-jobs/book-repair"),
    },
    {
      id: "home",
      icon: "car-sport-outline",
      label: "Browse vehicles",
      subtitle: "View inventory and reserve a unit",
      accent: "#38bdf8",
      onPress: () => router.push("/(customer)"),
    },
  ];

  const statsLoading = repairsLoading || bookingsLoading;

  return (
    <View className="flex-1 bg-black" style={{ paddingTop: insets.top }}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingBottom: insets.bottom + 96,
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#10b981"
          />
        }
      >
        {/* Header */}
        <Animated.View entering={FadeInDown.duration(400)} className="pt-2 mb-6">
          <Text className="text-emerald-400 text-[11px] font-semibold tracking-[2px] uppercase mb-1">
            Account
          </Text>
          <Text className="text-3xl font-bold text-white tracking-tight">Profile</Text>
        </Animated.View>

        {/* Profile hero */}
        <Animated.View entering={FadeInDown.delay(80).duration(450)}>
          <LinearGradient
            colors={["#064e3b", "#065f46", "#0f172a"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ borderRadius: 24, padding: 20, marginBottom: 20 }}
          >
            <View className="flex-row items-center gap-4">
              <View className="w-16 h-16 rounded-2xl bg-black/30 border border-white/15 items-center justify-center">
                <Text className="text-emerald-300 text-xl font-bold">
                  {getInitials(user?.name)}
                </Text>
              </View>
              <View className="flex-1 min-w-0">
                <Text className="text-white text-xl font-bold tracking-tight" numberOfLines={1}>
                  {user?.name ?? "Customer"}
                </Text>
                <Text className="text-emerald-200/70 text-sm mt-0.5" numberOfLines={1}>
                  {user?.email ?? "—"}
                </Text>
                <View className="flex-row items-center gap-2 mt-2">
                  <View className="px-2.5 py-1 rounded-full bg-emerald-400/15 border border-emerald-400/25">
                    <Text className="text-emerald-300 text-[10px] font-semibold uppercase tracking-wide">
                      {formatRole(user?.role)}
                    </Text>
                  </View>
                  {user?.email_verified_at ? (
                    <View className="flex-row items-center gap-1">
                      <Ionicons name="checkmark-circle" size={12} color="#6ee7b7" />
                      <Text className="text-emerald-200/60 text-[10px]">Verified</Text>
                    </View>
                  ) : null}
                </View>
              </View>
            </View>
            <Text className="text-emerald-200/50 text-xs mt-4">
              {formatMemberSince(user?.created_at)}
            </Text>
          </LinearGradient>
        </Animated.View>

        {/* Stats */}
        <Animated.View entering={FadeInDown.delay(140).duration(450)} className="mb-5">
          <Text className="text-neutral-500 text-[11px] font-semibold tracking-[2px] uppercase mb-3">
            Your activity
          </Text>
          {statsLoading ? (
            <View className="h-28 items-center justify-center rounded-2xl bg-neutral-900/50 border border-white/5">
              <ActivityIndicator color="#10b981" />
            </View>
          ) : (
            <View className="flex-row gap-3">
              <StatCard
                label="Repair jobs"
                value={stats.repairs}
                accent="#fbbf24"
                icon="construct"
              />
              <StatCard
                label="Reservations"
                value={stats.bookings}
                accent="#a78bfa"
                icon="calendar"
              />
            </View>
          )}
        </Animated.View>

        {/* Quick navigation */}
        <Animated.View
          entering={FadeInDown.delay(200).duration(450)}
          className="rounded-3xl border border-white/6 bg-neutral-900/50 px-4 mb-5"
        >
          <Text className="text-neutral-500 text-[11px] font-semibold tracking-[2px] uppercase pt-4 pb-1">
            Quick links
          </Text>
          {menuItems.map((item, index) => (
            <View key={item.id}>
              <MenuRow item={item} />
              {index < menuItems.length - 1 ? (
                <View className="h-px bg-white/5" />
              ) : null}
            </View>
          ))}
        </Animated.View>

        {/* Account details */}
        <Animated.View
          entering={FadeInDown.delay(260).duration(450)}
          className="rounded-3xl border border-white/6 bg-neutral-900/50 px-4 mb-5"
        >
          <Text className="text-neutral-500 text-[11px] font-semibold tracking-[2px] uppercase pt-4 pb-1">
            Account details
          </Text>
          <InfoRow icon="person-outline" label="Full name" value={user?.name ?? "—"} />
          <InfoRow icon="mail-outline" label="Email" value={user?.email ?? "—"} />
          <InfoRow
            icon="finger-print-outline"
            label="User ID"
            value={user?.id != null ? String(user.id) : "—"}
          />
          <View className="pb-2" />
        </Animated.View>

        {/* Support card */}
        <Animated.View
          entering={FadeInDown.delay(320).duration(450)}
          className="rounded-3xl border border-white/6 bg-neutral-900/50 p-5 mb-6"
        >
          <View className="flex-row items-start gap-3">
            <View className="w-10 h-10 rounded-xl bg-sky-500/15 items-center justify-center">
              <Ionicons name="storefront-outline" size={20} color="#38bdf8" />
            </View>
            <View className="flex-1">
              <Text className="text-white font-semibold text-base">Japan Trading</Text>
              <Text className="text-neutral-500 text-sm mt-1 leading-5">
                Mon–Sat, 8AM–6PM. Visit us for estimates, reservations, and repair
                consultations.
              </Text>
            </View>
          </View>
        </Animated.View>

        {/* Sign out */}
        <Animated.View entering={FadeInDown.delay(380).duration(450)}>
          <Pressable
            onPress={handleLogout}
            disabled={loggingOut}
            className={`flex-row items-center justify-center gap-2 rounded-2xl border border-red-500/25 bg-red-500/10 py-4 active:opacity-80 ${
              loggingOut ? "opacity-60" : ""
            }`}
          >
            {loggingOut ? (
              <ActivityIndicator color="#f87171" size="small" />
            ) : (
              <Ionicons name="log-out-outline" size={20} color="#f87171" />
            )}
            <Text className="text-red-400 font-bold text-base">
              {loggingOut ? "Signing out..." : "Sign out"}
            </Text>
          </Pressable>
          <Text className="text-neutral-600 text-[11px] text-center mt-4">
            Japan Trading Mobile · v1.0.0
          </Text>
        </Animated.View>
      </ScrollView>

      <ConfirmModal
        visible={signOutModalVisible}
        title="Sign out"
        message="Are you sure you want to sign out of your account?"
        cancelLabel="Cancel"
        confirmLabel="Sign out"
        loading={loggingOut}
        onCancel={() => !loggingOut && setSignOutModalVisible(false)}
        onConfirm={confirmLogout}
      />

      <StatusModal
        visible={errorModalVisible}
        variant="cancel"
        title="Couldn't sign out"
        message="Something went wrong. Please try again."
        buttonLabel="OK"
        onDismiss={() => setErrorModalVisible(false)}
      />
    </View>
  );
}
