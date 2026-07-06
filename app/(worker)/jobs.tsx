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

import { useAuth } from "@/context/AuthContext";
import { getWorkerJobs } from "@/services/repairs";
import { RepairJob } from "@/types/repair";

const ACCENT = "#10b981";
const JOB_STEPS = ["pending", "confirmed", "assigned", "in_progress", "completed"];

const statusConfig: Record<
  string,
  { bg: string; text: string; dot: string; label: string }
> = {
  confirmed: {
    bg: "bg-emerald-500/15",
    text: "text-emerald-400",
    dot: "#34d399",
    label: "Confirmed",
  },
  assigned: {
    bg: "bg-indigo-500/15",
    text: "text-indigo-400",
    dot: "#818cf8",
    label: "Assigned",
  },
  in_progress: {
    bg: "bg-amber-500/15",
    text: "text-amber-400",
    dot: "#fbbf24",
    label: "In Progress",
  },
};

const serviceStatusColors: Record<string, { bg: string; text: string }> = {
  pending: { bg: "bg-amber-500/15", text: "text-amber-400" },
  assigned: { bg: "bg-indigo-500/15", text: "text-indigo-400" },
  in_progress: { bg: "bg-sky-500/15", text: "text-sky-400" },
  completed: { bg: "bg-emerald-500/15", text: "text-emerald-400" },
};

const getStatus = (status: string) =>
  statusConfig[status] ?? {
    bg: "bg-neutral-500/15",
    text: "text-neutral-400",
    dot: "#a3a3a3",
    label: status.replace(/_/g, " "),
  };

function formatCurrency(value: number | string) {
  return Number(value || 0).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function getAssignedServices(job: RepairJob, workerId?: number) {
  if (!workerId) return [];
  return (job.services ?? []).filter((service) =>
    service.workers?.some((worker) => worker.id === workerId)
  );
}

function MiniProgress({ status }: { status: string }) {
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

function JobCard({
  item,
  index,
  workerId,
  onPress,
}: {
  item: RepairJob;
  index: number;
  workerId?: number;
  onPress: () => void;
}) {
  const status = getStatus(item.status);
  const myServices = getAssignedServices(item, workerId);
  const tasksInProgress = myServices.filter((s) => s.pivot?.status === "in_progress").length;
  const tasksCompleted = myServices.filter((s) => s.pivot?.status === "completed").length;
  const customerName = item.vehicle?.user?.name;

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
                <Text className="text-neutral-400 text-[10px] font-bold">#{item.id}</Text>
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
              {item.vehicle?.brand} {item.vehicle?.model}
            </Text>
            <Text className="text-neutral-500 text-xs font-mono mt-0.5">
              {item.vehicle?.plate_number}
            </Text>

            <MiniProgress status={item.status} />
          </View>
        </View>

        <View className="px-4 pb-4 pt-0">
          <View className="flex-row flex-wrap gap-2 mt-1 mb-3">
            {customerName ? (
              <View className="flex-row items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-neutral-800/80">
                <Ionicons name="person-outline" size={12} color="#a3a3a3" />
                <Text className="text-neutral-300 text-xs" numberOfLines={1}>
                  {customerName}
                </Text>
              </View>
            ) : null}
            <View className="flex-row items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-neutral-800/80">
              <Ionicons name="construct-outline" size={12} color="#a3a3a3" />
              <Text className="text-neutral-300 text-xs">
                {myServices.length} task{myServices.length !== 1 ? "s" : ""} assigned
              </Text>
            </View>
            {tasksInProgress > 0 ? (
              <View className="flex-row items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-sky-500/15">
                <Ionicons name="hammer-outline" size={12} color="#38bdf8" />
                <Text className="text-sky-300 text-xs">{tasksInProgress} in progress</Text>
              </View>
            ) : null}
            {tasksCompleted > 0 ? (
              <View className="flex-row items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-500/15">
                <Ionicons name="checkmark-circle-outline" size={12} color="#34d399" />
                <Text className="text-emerald-300 text-xs">{tasksCompleted} done</Text>
              </View>
            ) : null}
            {item.vehicle?.body_type ? (
              <View className="flex-row items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-neutral-800/80">
                <Ionicons name="shapes-outline" size={12} color="#a3a3a3" />
                <Text className="text-neutral-300 text-xs capitalize">
                  {item.vehicle.body_type}
                </Text>
              </View>
            ) : null}
          </View>

          {myServices.length > 0 ? (
            <View className="flex-row flex-wrap gap-2 mb-3">
              {myServices.map((service) => {
                const svcStyle =
                  serviceStatusColors[service.pivot?.status ?? ""] ?? {
                    bg: "bg-neutral-800/80",
                    text: "text-neutral-300",
                  };
                return (
                  <View
                    key={service.id}
                    className={`px-2.5 py-1.5 rounded-lg border border-white/5 ${svcStyle.bg}`}
                  >
                    <Text className={`text-xs font-medium ${svcStyle.text}`}>
                      {service.name}
                    </Text>
                  </View>
                );
              })}
            </View>
          ) : null}

          <View className="flex-row items-center justify-between pt-3 border-t border-white/6">
            <View>
              <Text className="text-neutral-600 text-[10px] uppercase font-semibold mb-0.5">
                Job estimate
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

export default function WorkerJobsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  const {
    data: jobs = [],
    isLoading,
    isError,
    refetch,
  } = useQuery<RepairJob[]>({
    queryKey: ["worker-jobs"],
    queryFn: getWorkerJobs,
  });

  const stats = useMemo(() => {
    const assigned = jobs.filter((job) => job.status === "assigned").length;
    const inProgress = jobs.filter((job) => job.status === "in_progress").length;
    const openTasks = jobs.reduce((count, job) => {
      const mine = getAssignedServices(job, user?.id);
      return count + mine.filter((s) => s.pivot?.status !== "completed").length;
    }, 0);
    return { total: jobs.length, assigned, inProgress, openTasks };
  }, [jobs, user?.id]);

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
        <ActivityIndicator size="large" color={ACCENT} />
        <Text className="text-neutral-500 text-sm mt-3">Loading your jobs...</Text>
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
        <Text className="text-white text-base font-semibold mb-1">Couldn't load jobs</Text>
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
          <Text
            className="text-[11px] font-semibold tracking-[2px] uppercase mb-1"
            style={{ color: ACCENT }}
          >
            Workshop
          </Text>
          <Text className="text-white text-2xl font-bold tracking-tight">My Jobs</Text>
          <Text className="text-neutral-500 text-sm mt-1">
            Assigned repairs, tasks, and live job progress.
          </Text>
        </View>
        <Pressable
          onPress={() => router.push("/(worker)")}
          className="flex-row items-center gap-1.5 bg-emerald-400 px-4 py-2.5 rounded-xl active:opacity-90"
        >
          <Ionicons name="grid-outline" size={18} color="#000" />
          <Text className="text-black font-bold text-sm">Stats</Text>
        </Pressable>
      </View>

      {jobs.length > 0 ? (
        <View className="flex-row gap-3 mb-3">
          <StatPill label="Total jobs" value={stats.total} accent={ACCENT} />
          <StatPill label="In progress" value={stats.inProgress} accent="#fbbf24" />
          <StatPill label="Assigned" value={stats.assigned} accent="#818cf8" />
        </View>
      ) : null}

      {jobs.length > 0 ? (
        <View className="mb-5">
          <View className="rounded-2xl border border-white/6 bg-neutral-900/80 p-3.5 flex-row items-center justify-between">
            <View>
              <Text className="text-neutral-500 text-[11px] uppercase tracking-wide font-semibold">
                Open tasks
              </Text>
              <Text className="text-white text-2xl font-bold mt-0.5">{stats.openTasks}</Text>
            </View>
            <View className="w-10 h-10 rounded-xl bg-emerald-500/15 items-center justify-center">
              <Ionicons name="hammer-outline" size={20} color={ACCENT} />
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );

  return (
    <View className="flex-1 bg-black" style={{ paddingTop: insets.top }}>
      <FlatList
        data={jobs}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item, index }) => (
          <JobCard
            item={item}
            index={index}
            workerId={user?.id}
            onPress={() => router.push(`/repair-jobs/${item.id}`)}
          />
        )}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={
          <View className="flex-1 items-center justify-center px-4 py-16 rounded-3xl border border-white/6 bg-neutral-900/40">
            <LinearGradient
              colors={["#064e3b", "#1c1917"]}
              style={{
                width: 72,
                height: 72,
                borderRadius: 20,
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 16,
              }}
            >
              <Ionicons name="briefcase" size={32} color={ACCENT} />
            </LinearGradient>
            <Text className="text-white text-lg font-bold mb-1.5">No active jobs</Text>
            <Text className="text-neutral-500 text-sm text-center mb-6 leading-5">
              When an admin assigns you to a repair service, it will appear here with your tasks
              and progress.
            </Text>
            <Pressable
              onPress={() => router.push("/(worker)")}
              className="flex-row items-center gap-2 bg-emerald-400 py-3 px-6 rounded-xl"
            >
              <Ionicons name="grid-outline" size={18} color="#000" />
              <Text className="text-black font-bold text-sm">View dashboard</Text>
            </Pressable>
          </View>
        }
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingBottom: insets.bottom + 96,
          flexGrow: jobs.length === 0 ? 1 : undefined,
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={ACCENT} />
        }
      />
    </View>
  );
}
