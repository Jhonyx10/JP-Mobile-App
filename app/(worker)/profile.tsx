import { useState } from "react";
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
import { api } from "@/services/api";
import { tokenStorage, type StoredUser } from "@/services/tokenStorage";
import ConfirmModal from "@/components/ConfirmModal";
import StatusModal from "@/components/StatusModal";

const ACCENT = "#10b981";

function getInitials(name?: string) {
  if (!name?.trim()) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatMemberSince(dateStr?: string | null) {
  if (!dateStr) return "Team member";
  return `Team member since ${new Date(dateStr).toLocaleDateString("en-PH", {
    month: "long",
    year: "numeric",
  })}`;
}

function formatRole(role?: string) {
  if (!role) return "Worker";
  return role.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatSpecialty(user?: StoredUser | null) {
  const specialty = user?.worker_type?.name;
  if (!specialty) return "General technician";
  return specialty.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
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
  value: string;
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
      <Text className="text-white text-lg font-bold" numberOfLines={2}>
        {value}
      </Text>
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

async function fetchCurrentUser(): Promise<StoredUser> {
  const [response, stored] = await Promise.all([
    api.get<StoredUser>("/user"),
    tokenStorage.getUser(),
  ]);
  const data = response.data;
  return {
    ...data,
    worker_type: data.worker_type ?? stored?.worker_type ?? null,
    worker_type_id: data.worker_type_id ?? stored?.worker_type_id ?? null,
  };
}

export default function WorkerProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { user, signOut } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [signOutModalVisible, setSignOutModalVisible] = useState(false);
  const [errorModalVisible, setErrorModalVisible] = useState(false);

  const {
    data: profileUser,
    isLoading: profileLoading,
    refetch: refetchProfile,
  } = useQuery({
    queryKey: ["worker-profile"],
    queryFn: fetchCurrentUser,
    initialData: user ?? undefined,
  });

  const displayUser = profileUser ?? user;
  const specialty = formatSpecialty(displayUser);

  const onRefresh = async () => {
    setRefreshing(true);
    await refetchProfile();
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
      id: "jobs",
      icon: "briefcase-outline",
      label: "My jobs",
      subtitle: "View assigned repair tasks",
      accent: ACCENT,
      onPress: () => router.push("/(worker)/jobs"),
    },
  ];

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
            tintColor={ACCENT}
          />
        }
      >
        <Animated.View entering={FadeInDown.duration(400)} className="pt-2 mb-6">
          <Text
            className="text-[11px] font-semibold tracking-[2px] uppercase mb-1"
            style={{ color: ACCENT }}
          >
            Workshop
          </Text>
          <Text className="text-3xl font-bold text-white tracking-tight">Profile</Text>
        </Animated.View>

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
                  {getInitials(displayUser?.name)}
                </Text>
              </View>
              <View className="flex-1 min-w-0">
                <Text className="text-white text-xl font-bold tracking-tight" numberOfLines={1}>
                  {displayUser?.name ?? "Worker"}
                </Text>
                <Text className="text-emerald-200/70 text-sm mt-0.5" numberOfLines={1}>
                  {displayUser?.email ?? "—"}
                </Text>
                <View className="flex-row items-center gap-2 mt-2 flex-wrap">
                  <View className="px-2.5 py-1 rounded-full bg-emerald-400/15 border border-emerald-400/25">
                    <Text className="text-emerald-300 text-[10px] font-semibold uppercase tracking-wide">
                      {formatRole(displayUser?.role)}
                    </Text>
                  </View>
                  <View className="px-2.5 py-1 rounded-full bg-black/25 border border-white/10">
                    <Text className="text-emerald-100/80 text-[10px] font-semibold uppercase tracking-wide">
                      {specialty}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
            <Text className="text-emerald-200/50 text-xs mt-4">
              {formatMemberSince(displayUser?.created_at)}
            </Text>
          </LinearGradient>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(140).duration(450)} className="mb-5">
          <Text className="text-neutral-500 text-[11px] font-semibold tracking-[2px] uppercase mb-3">
            At a glance
          </Text>
          {profileLoading && !displayUser ? (
            <View className="h-28 items-center justify-center rounded-2xl bg-neutral-900/50 border border-white/5">
              <ActivityIndicator color={ACCENT} />
            </View>
          ) : (
            <View className="flex-row gap-3">
              <StatCard
                label="Specialty"
                value={specialty}
                accent={ACCENT}
                icon="construct"
              />
              <StatCard
                label="Access"
                value="Mobile"
                accent="#34d399"
                icon="phone-portrait-outline"
              />
            </View>
          )}
        </Animated.View>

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

        <Animated.View
          entering={FadeInDown.delay(260).duration(450)}
          className="rounded-3xl border border-white/6 bg-neutral-900/50 px-4 mb-5"
        >
          <Text className="text-neutral-500 text-[11px] font-semibold tracking-[2px] uppercase pt-4 pb-1">
            Account details
          </Text>
          <InfoRow icon="person-outline" label="Full name" value={displayUser?.name ?? "—"} />
          <InfoRow icon="mail-outline" label="Email" value={displayUser?.email ?? "—"} />
          <InfoRow icon="hammer-outline" label="Specialty" value={specialty} />
          <InfoRow
            icon="finger-print-outline"
            label="Employee ID"
            value={displayUser?.id != null ? String(displayUser.id) : "—"}
          />
          <View className="pb-2" />
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(320).duration(450)}
          className="rounded-3xl border border-white/6 bg-neutral-900/50 p-5 mb-6"
        >
          <View className="flex-row items-start gap-3">
            <View className="w-10 h-10 rounded-xl bg-emerald-500/15 items-center justify-center">
              <Ionicons name="shield-checkmark-outline" size={20} color={ACCENT} />
            </View>
            <View className="flex-1">
              <Text className="text-white font-semibold text-base">Workshop guidelines</Text>
              <Text className="text-neutral-500 text-sm mt-1 leading-5">
                Mon–Sat, 8AM–6PM. Check in with your supervisor for new assignments and
                update job progress through the admin dashboard.
              </Text>
            </View>
          </View>
        </Animated.View>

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
            Japan Trading Worker · v1.0.0
          </Text>
        </Animated.View>
      </ScrollView>

      <ConfirmModal
        visible={signOutModalVisible}
        title="Sign out"
        message="Are you sure you want to sign out of your worker account?"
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
