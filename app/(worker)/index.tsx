import { useState, type ReactNode } from "react";
import {
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  Pressable,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import Animated, { FadeInDown } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/context/AuthContext";
import { getWorkerDashboard } from "@/services/repairs";
import SimpleBarChart from "@/components/charts/SimpleBarChart";

const ACCENT = "#10b981";

const STATUS_COLORS: Record<string, string> = {
  Confirmed: "#34d399",
  Assigned: "#818cf8",
  "In Progress": "#fbbf24",
  Completed: "#34d399",
};

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function formatSpecialty(user: ReturnType<typeof useAuth>["user"]) {
  const specialty = user?.worker_type?.name;
  if (!specialty) return "Technician";
  return specialty.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function SummaryCard({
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
    <View className="flex-1 rounded-2xl border border-white/6 bg-neutral-900/80 p-3.5 min-w-[46%]">
      <View
        className="w-8 h-8 rounded-lg items-center justify-center mb-2"
        style={{ backgroundColor: `${accent}22` }}
      >
        <Ionicons name={icon} size={16} color={accent} />
      </View>
      <Text className="text-white text-2xl font-bold">{value}</Text>
      <Text className="text-neutral-500 text-[11px] mt-0.5">{label}</Text>
    </View>
  );
}

function ChartCard({
  title,
  subtitle,
  children,
  delay = 0,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  delay?: number;
}) {
  return (
    <Animated.View
      entering={FadeInDown.delay(delay).duration(450)}
      className="rounded-3xl border border-white/6 bg-neutral-900/50 p-5 mb-4"
    >
      <Text className="text-white font-semibold text-base">{title}</Text>
      {subtitle ? (
        <Text className="text-neutral-500 text-xs mt-0.5 mb-4">{subtitle}</Text>
      ) : (
        <View className="mb-4" />
      )}
      {children}
    </Animated.View>
  );
}

export default function WorkerDashboardScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  const {
    data: dashboard,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["worker-dashboard"],
    queryFn: getWorkerDashboard,
  });

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const firstName = user?.name?.split(" ")[0] ?? "there";
  const specialty = formatSpecialty(user);
  const summary = dashboard?.summary;

  const statusChartData =
    dashboard?.by_status.map((item) => ({
      ...item,
      color: STATUS_COLORS[item.label] ?? ACCENT,
    })) ?? [];

  if (isLoading) {
    return (
      <View
        className="flex-1 items-center justify-center bg-black"
        style={{ paddingTop: insets.top }}
      >
        <ActivityIndicator size="large" color={ACCENT} />
        <Text className="text-neutral-500 text-sm mt-3">Loading dashboard...</Text>
      </View>
    );
  }

  if (isError || !dashboard) {
    return (
      <View
        className="flex-1 items-center justify-center bg-black px-8"
        style={{ paddingTop: insets.top }}
      >
        <View className="w-14 h-14 rounded-2xl bg-neutral-900 items-center justify-center mb-4">
          <Ionicons name="cloud-offline-outline" size={28} color="#737373" />
        </View>
        <Text className="text-white text-base font-semibold mb-1">Couldn't load dashboard</Text>
        <Text className="text-neutral-500 text-sm text-center mb-5">
          Check your connection and try again.
        </Text>
        <Pressable onPress={() => refetch()} className="bg-emerald-500 px-5 py-2.5 rounded-xl">
          <Text className="text-white font-bold text-sm">Retry</Text>
        </Pressable>
      </View>
    );
  }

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
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={ACCENT} />
        }
      >
        <Animated.View entering={FadeInDown.duration(400)} className="pt-2 mb-5">
          <Text
            className="text-[11px] font-semibold tracking-[2px] uppercase mb-1"
            style={{ color: ACCENT }}
          >
            Workshop
          </Text>
          <Text className="text-3xl font-bold text-white tracking-tight">
            {getGreeting()}, {firstName}
          </Text>
          <Text className="text-neutral-500 text-sm mt-1.5 leading-5">
            {specialty} · performance overview
          </Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(60).duration(450)} className="mb-5">
          <LinearGradient
            colors={["#064e3b", "#065f46", "#0f172a"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ borderRadius: 20, padding: 18 }}
          >
            <View className="flex-row items-center justify-between">
              <View className="flex-1">
                <Text className="text-emerald-200/70 text-xs uppercase tracking-wide font-semibold">
                  Active workload
                </Text>
                <Text className="text-white text-4xl font-bold mt-1">{summary?.active ?? 0}</Text>
                <Text className="text-emerald-200/60 text-sm mt-1">
                  {summary?.tasks_assigned ?? 0} service task
                  {(summary?.tasks_assigned ?? 0) !== 1 ? "s" : ""} assigned
                </Text>
              </View>
              <Pressable
                onPress={() => router.push("/(worker)/jobs")}
                className="bg-emerald-400 px-4 py-3 rounded-2xl active:opacity-90"
              >
                <Text className="text-black text-xs font-bold">View jobs</Text>
              </Pressable>
            </View>
          </LinearGradient>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(120).duration(450)}
          className="flex-row flex-wrap gap-3 mb-5"
        >
          <SummaryCard
            label="Assigned"
            value={summary?.assigned ?? 0}
            accent="#818cf8"
            icon="person-outline"
          />
          <SummaryCard
            label="In progress"
            value={summary?.in_progress ?? 0}
            accent="#fbbf24"
            icon="hammer-outline"
          />
          <SummaryCard
            label="Completed"
            value={summary?.completed ?? 0}
            accent="#34d399"
            icon="checkmark-circle-outline"
          />
          <SummaryCard
            label="Tasks"
            value={summary?.tasks_assigned ?? 0}
            accent={ACCENT}
            icon="construct-outline"
          />
        </Animated.View>

        <ChartCard
          title="Jobs by status"
          subtitle="All non-cancelled jobs you're assigned to"
          delay={180}
        >
          <SimpleBarChart
            data={statusChartData}
            emptyLabel="No job status data yet"
          />
        </ChartCard>

        <ChartCard
          title="Activity this week"
          subtitle="Jobs touched per day (last 7 days)"
          delay={240}
        >
          <SimpleBarChart
            data={dashboard.weekly}
            accentColor="#34d399"
            emptyLabel="No activity recorded this week"
          />
        </ChartCard>

        <ChartCard
          title="Tasks by service"
          subtitle="Your assigned service lines"
          delay={300}
        >
          <SimpleBarChart
            data={dashboard.by_service}
            accentColor="#6ee7b7"
            emptyLabel="No service assignments yet"
            maxBarHeight={100}
          />
        </ChartCard>
      </ScrollView>
    </View>
  );
}
