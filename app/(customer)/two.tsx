import { useState } from "react";
import {
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { useRouter } from "expo-router";
import Animated, {
  FadeIn,
  FadeInDown,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from "react-native-reanimated";
import { useQuery } from "@tanstack/react-query";

import { Text, View } from "@/components/Themed";
import { getMyRepairs } from "@/services/repairs";
import { RepairJob } from "@/types/repair";

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

function PressableScale({ children, onPress, className }: any) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedTouchable
      className={className}
      style={animatedStyle}
      activeOpacity={0.9}
      onPressIn={() => (scale.value = withSpring(0.96, { damping: 15 }))}
      onPressOut={() => (scale.value = withSpring(1, { damping: 15 }))}
      onPress={onPress}
    >
      {children}
    </AnimatedTouchable>
  );
}

const statusColors: Record<string, { bg: string; text: string }> = {
  pending: { bg: "bg-amber-500/15", text: "text-amber-400" },
  confirmed: { bg: "bg-sky-500/15", text: "text-sky-400" },
  assigned: { bg: "bg-indigo-500/15", text: "text-indigo-400" },
  in_progress: { bg: "bg-blue-500/15", text: "text-blue-400" },
  completed: { bg: "bg-emerald-500/15", text: "text-emerald-400" },
  cancelled: { bg: "bg-red-500/15", text: "text-red-400" },
};

const getStatusStyle = (status: string) =>
  statusColors[status] ?? { bg: "bg-neutral-500/15", text: "text-neutral-400" };

export default function TabTwoScreen() {
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);

  const {
    data: repairs = [],
    isLoading,
    isError,
    refetch,
  } = useQuery<RepairJob[]>({
    queryKey: ["my-repairs"],
    queryFn: () => getMyRepairs(),
  });

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const renderItem = ({ item, index }: { item: RepairJob; index: number }) => {
    const style = getStatusStyle(item.status);
    return (
      <Animated.View entering={FadeInDown.delay(index * 60).springify()}>
        <PressableScale
          className="bg-neutral-900/60 border border-white/5 rounded-2xl p-4 mb-3"
          onPress={() => router.push(`/repair-jobs/${item.id}`)}
        >
          <View className="flex-row justify-between items-start mb-2">
            <View className="flex-1 pr-3">
              <Text className="text-white text-base font-semibold">
                {item.vehicle.brand} {item.vehicle.model}
              </Text>
              <Text className="text-neutral-500 text-xs mt-0.5 tracking-wide">
                {item.vehicle.plate_number}
              </Text>
            </View>
            <View className={`px-2 py-1 rounded-md ${style.bg}`}>
              <Text
                className={`text-[10px] font-semibold uppercase tracking-wide ${style.text}`}
              >
                {item.status.replace("_", " ")}
              </Text>
            </View>
          </View>

          <View className="flex-row justify-between items-center pt-3 mt-1 border-t border-white/5">
            <Text className="text-white text-base font-bold">
              ₱
              {Number(item.total_estimated_cost).toLocaleString("en-PH", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </Text>
            <Text className="text-amber-400 text-sm font-medium">
              View details →
            </Text>
          </View>
        </PressableScale>
      </Animated.View>
    );
  };

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-black">
        <ActivityIndicator size="large" color="#f59e0b" />
      </View>
    );
  }

  if (isError) {
    return (
      <View className="flex-1 items-center justify-center bg-black px-8">
        <Text className="text-white text-base font-semibold mb-1">
          Couldn't load your repairs
        </Text>
        <Text className="text-neutral-500 text-sm text-center mb-5">
          Something went wrong. Pull down to try again, or tap below.
        </Text>
        <PressableScale
          className="bg-amber-500 py-2.5 px-5 rounded-xl"
          onPress={() => refetch()}
        >
          <Text className="text-black font-semibold text-sm">Retry</Text>
        </PressableScale>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-black pt-4">
      <View className="flex-row justify-between items-center px-5 mb-5">
        <View>
          <Text className="text-amber-400 text-[11px] font-semibold tracking-[2px] uppercase mb-1">
            Garage
          </Text>
          <Text className="text-white text-2xl font-bold tracking-tight">
            My repairs
          </Text>
        </View>
        <PressableScale
          className="bg-emerald-500 py-2.5 px-4 rounded-xl"
          onPress={() => router.push("/repair-jobs/book-repair")}
        >
          <Text className="text-black font-semibold text-sm">Book repair</Text>
        </PressableScale>
      </View>

      <FlatList
        data={repairs}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderItem}
        contentContainerStyle={
          repairs.length === 0
            ? { flexGrow: 1, paddingHorizontal: 20 }
            : { paddingHorizontal: 20, paddingBottom: 24 }
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#f59e0b"
          />
        }
        ListEmptyComponent={
          <Animated.View
            entering={FadeIn.delay(150).duration(400)}
            className="flex-1 items-center justify-center px-8"
          >
            <View className="w-14 h-14 rounded-full bg-neutral-900 border border-white/5 items-center justify-center mb-4">
              <Text className="text-2xl">🔧</Text>
            </View>
            <Text className="text-white text-lg font-bold mb-1.5">
              No repairs yet
            </Text>
            <Text className="text-neutral-500 text-sm text-center mb-6">
              Book your first vehicle repair or maintenance to get started.
            </Text>
            <PressableScale
              className="bg-emerald-500 py-3 px-6 rounded-xl"
              onPress={() => router.push("/repair-jobs/book-repair")}
            >
              <Text className="text-black font-semibold text-sm">
                Book a repair
              </Text>
            </PressableScale>
          </Animated.View>
        }
      />
    </View>
  );
}
