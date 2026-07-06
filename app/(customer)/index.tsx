import {
  Text,
  View,
  ActivityIndicator,
  Pressable,
  Image,
  FlatList,
  ScrollView,
  RefreshControl,
  Dimensions,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { getVehicles } from "@/services/vehicle";
import { useAuth } from "@/context/AuthContext";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const PROMO_WIDTH = SCREEN_WIDTH - 40;

type SaleVehicle = {
  id: number | string;
  brand: string;
  model: string;
  body_type?: string;
  transmission?: string;
  engine_type?: string;
  status: string;
  price?: number | string | null;
  image_url?: string | null;
};

const PROMOTIONS = [
  {
    id: "p1",
    tag: "Featured",
    title: "Premium Body Building",
    subtitle: "Custom fabrication, paint jobs & chassis work by certified specialists.",
    colors: ["#065f46", "#047857", "#10b981"] as const,
    icon: "construct" as const,
  },
  {
    id: "p2",
    tag: "New Arrivals",
    title: "Fresh Inventory Weekly",
    subtitle: "Browse newly listed vehicles — inspected and ready for reservation.",
    colors: ["#1e3a5f", "#1d4ed8", "#38bdf8"] as const,
    icon: "car-sport" as const,
  },
  {
    id: "p3",
    tag: "Workshop",
    title: "Book Repair Online",
    subtitle: "Schedule maintenance, track job status, and pay downpayments in-app.",
    colors: ["#4c1d95", "#7c3aed", "#a78bfa"] as const,
    icon: "calendar" as const,
  },
];

const ANNOUNCEMENTS = [
  {
    id: "a1",
    icon: "megaphone-outline" as const,
    title: "Shop hours",
    message: "Mon–Sat, 8AM–6PM. Walk-ins welcome for quick estimates.",
    accent: "#34d399",
  },
  {
    id: "a2",
    icon: "shield-checkmark-outline" as const,
    title: "Quality assured",
    message: "Every listed unit passes our pre-sale inspection checklist.",
    accent: "#38bdf8",
  },
  {
    id: "a3",
    icon: "card-outline" as const,
    title: "Easy reservation",
    message: "Reserve online with secure checkout — hold your unit today.",
    accent: "#fbbf24",
  },
];

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function formatPrice(value?: number | string | null) {
  if (value == null || value === "") return "Price on request";
  return `₱${Number(value).toLocaleString("en-PH", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
}

function PromoCard({
  item,
  onPress,
}: {
  item: (typeof PROMOTIONS)[number];
  onPress?: () => void;
}) {
  return (
    <Pressable onPress={onPress} className="active:opacity-95">
      <LinearGradient
        colors={[...item.colors]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          width: PROMO_WIDTH,
          borderRadius: 24,
          padding: 20,
          minHeight: 148,
          justifyContent: "space-between",
        }}
      >
        <View className="flex-row items-start justify-between">
          <View className="px-2.5 py-1 rounded-full bg-white/15">
            <Text className="text-white text-[10px] font-bold uppercase tracking-wider">
              {item.tag}
            </Text>
          </View>
          <View className="w-10 h-10 rounded-2xl bg-white/15 items-center justify-center">
            <Ionicons name={item.icon} size={20} color="#fff" />
          </View>
        </View>
        <View>
          <Text className="text-white text-xl font-bold tracking-tight mb-1">
            {item.title}
          </Text>
          <Text className="text-white/80 text-sm leading-5">{item.subtitle}</Text>
        </View>
      </LinearGradient>
    </Pressable>
  );
}

function AnnouncementCard({ item }: { item: (typeof ANNOUNCEMENTS)[number] }) {
  return (
    <View
      className="w-56 mr-3 rounded-2xl border border-white/8 bg-neutral-900/80 p-4"
      style={{ borderColor: "rgba(255,255,255,0.06)" }}
    >
      <View
        className="w-9 h-9 rounded-xl items-center justify-center mb-3"
        style={{ backgroundColor: `${item.accent}22` }}
      >
        <Ionicons name={item.icon} size={18} color={item.accent} />
      </View>
      <Text className="text-white font-semibold text-sm mb-1">{item.title}</Text>
      <Text className="text-neutral-500 text-xs leading-5">{item.message}</Text>
    </View>
  );
}

function VehicleCard({
  item,
  index,
  onPress,
}: {
  item: SaleVehicle;
  index: number;
  onPress: () => void;
}) {
  return (
    <Animated.View entering={FadeInDown.delay(index * 70).springify()}>
      <Pressable
        onPress={onPress}
        className="mb-4 rounded-3xl overflow-hidden border border-white/6 bg-neutral-900/70 active:opacity-95"
        style={{ borderColor: "rgba(255,255,255,0.06)" }}
      >
        <View className="relative">
          {item.image_url ? (
            <Image
              source={{ uri: item.image_url }}
              className="w-full h-48"
              resizeMode="cover"
            />
          ) : (
            <View className="w-full h-48 bg-neutral-800 items-center justify-center">
              <Ionicons name="car-outline" size={40} color="#525252" />
            </View>
          )}
          <LinearGradient
            colors={["transparent", "rgba(0,0,0,0.85)"]}
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 0,
              height: 90,
            }}
          />
          <View className="absolute bottom-3 left-4 right-4 flex-row items-end justify-between">
            <View className="flex-1 pr-3">
              <Text className="text-white text-lg font-bold" numberOfLines={1}>
                {item.brand} {item.model}
              </Text>
              <Text className="text-neutral-300 text-xs capitalize mt-0.5">
                {item.body_type ?? "Vehicle"}
              </Text>
            </View>
            <View className="px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/30">
              <Text className="text-emerald-400 text-[10px] font-bold uppercase">
                For Sale
              </Text>
            </View>
          </View>
        </View>

        <View className="p-4">
          <Text className="text-emerald-400 text-2xl font-bold mb-3">
            {formatPrice(item.price)}
          </Text>

          <View className="flex-row flex-wrap gap-2 mb-4">
            {item.transmission ? (
              <View className="flex-row items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-neutral-800/80">
                <Ionicons name="settings-outline" size={12} color="#a3a3a3" />
                <Text className="text-neutral-300 text-xs capitalize">
                  {item.transmission}
                </Text>
              </View>
            ) : null}
            {item.engine_type ? (
              <View className="flex-row items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-neutral-800/80">
                <Ionicons name="flash-outline" size={12} color="#a3a3a3" />
                <Text className="text-neutral-300 text-xs capitalize">
                  {item.engine_type}
                </Text>
              </View>
            ) : null}
          </View>

          <View className="flex-row items-center justify-between pt-3 border-t border-white/6">
            <Text className="text-neutral-500 text-xs">Tap to view details</Text>
            <View className="flex-row items-center gap-1 bg-emerald-400 px-4 py-2 rounded-xl">
              <Text className="text-black text-xs font-bold">View</Text>
              <Ionicons name="arrow-forward" size={14} color="#000" />
            </View>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

export default function CustomerHomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  const {
    data: response,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["vehicles"],
    queryFn: getVehicles,
  });

  const forSaleVehicles = useMemo(
    () =>
      (response?.data ?? []).filter(
        (vehicle: SaleVehicle) => vehicle.status === "for_sale"
      ),
    [response]
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const firstName = user?.name?.split(" ")[0] ?? "there";

  const listHeader = (
    <View className="mb-2">
      {/* Hero / greeting */}
      <View className="mb-6">
        <Text className="text-emerald-400 text-[11px] font-semibold tracking-[2px] uppercase mb-1">
          Japan Trading
        </Text>
        <Text className="text-3xl font-bold text-white tracking-tight">
          {getGreeting()}, {firstName}
        </Text>
        <Text className="text-neutral-500 text-sm mt-1.5 leading-5">
          Promotions, updates, and vehicles ready for reservation.
        </Text>
      </View>

      {/* Quick actions */}
      <View className="flex-row gap-3 mb-6">
        <Pressable
          onPress={() => router.push("/repair-jobs/book-repair")}
          className="flex-1 flex-row items-center gap-2.5 rounded-2xl border border-white/8 bg-neutral-900/80 px-4 py-3.5 active:opacity-90"
          style={{ borderColor: "rgba(255,255,255,0.06)" }}
        >
          <View className="w-9 h-9 rounded-xl bg-amber-500/15 items-center justify-center">
            <Ionicons name="construct" size={18} color="#fbbf24" />
          </View>
          <View className="flex-1">
            <Text className="text-white text-sm font-semibold">Book Repair</Text>
            <Text className="text-neutral-500 text-[11px]">Schedule service</Text>
          </View>
        </Pressable>
        <Pressable
          onPress={() => router.push("/(customer)/two")}
          className="flex-1 flex-row items-center gap-2.5 rounded-2xl border border-white/8 bg-neutral-900/80 px-4 py-3.5 active:opacity-90"
          style={{ borderColor: "rgba(255,255,255,0.06)" }}
        >
          <View className="w-9 h-9 rounded-xl bg-sky-500/15 items-center justify-center">
            <Ionicons name="list" size={18} color="#38bdf8" />
          </View>
          <View className="flex-1">
            <Text className="text-white text-sm font-semibold">My Repairs</Text>
            <Text className="text-neutral-500 text-[11px]">Track jobs</Text>
          </View>
        </Pressable>
      </View>

      {/* Promo carousel */}
      <View className="mb-6">
        <View className="flex-row items-center justify-between mb-3 px-0.5">
          <Text className="text-white font-semibold text-base">Promotions</Text>
          <Text className="text-neutral-600 text-xs">Swipe for more</Text>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={PROMO_WIDTH + 12}
          decelerationRate="fast"
          contentContainerStyle={{ gap: 12 }}
        >
          {PROMOTIONS.map((promo) => (
            <PromoCard
              key={promo.id}
              item={promo}
              onPress={
                promo.id === "p3"
                  ? () => router.push("/repair-jobs/book-repair")
                  : undefined
              }
            />
          ))}
        </ScrollView>
      </View>

      {/* Announcements / messages */}
      <View className="mb-6">
        <View className="flex-row items-center gap-2 mb-3 px-0.5">
          <Ionicons name="notifications-outline" size={16} color="#10b981" />
          <Text className="text-white font-semibold text-base">
            Announcements
          </Text>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingRight: 8 }}
        >
          {ANNOUNCEMENTS.map((item) => (
            <AnnouncementCard key={item.id} item={item} />
          ))}
        </ScrollView>
      </View>

      {/* Vehicles section header */}
      <View className="flex-row items-end justify-between mb-4 px-0.5">
        <View>
          <Text className="text-white text-lg font-bold">Vehicles For Sale</Text>
          <Text className="text-neutral-500 text-xs mt-0.5">
            Reserve online with secure checkout
          </Text>
        </View>
        <View className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/25">
          <Text className="text-emerald-400 text-xs font-bold">
            {forSaleVehicles.length}
          </Text>
        </View>
      </View>
    </View>
  );

  if (isLoading) {
    return (
      <View
        className="flex-1 justify-center items-center bg-black"
        style={{ paddingTop: insets.top }}
      >
        <ActivityIndicator size="large" color="#10b981" />
        <Text className="text-neutral-500 text-sm mt-3">Loading showroom...</Text>
      </View>
    );
  }

  if (isError) {
    return (
      <View
        className="flex-1 justify-center items-center bg-black px-8"
        style={{ paddingTop: insets.top }}
      >
        <View className="w-14 h-14 rounded-full bg-neutral-900 items-center justify-center mb-4">
          <Ionicons name="cloud-offline-outline" size={28} color="#737373" />
        </View>
        <Text className="text-white font-semibold mb-1">Couldn't load home</Text>
        <Text className="text-neutral-500 text-sm text-center mb-5">
          Check your connection and try again.
        </Text>
        <Pressable
          onPress={() => refetch()}
          className="bg-emerald-400 px-5 py-2.5 rounded-xl"
        >
          <Text className="text-black font-bold text-sm">Retry</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-black" style={{ paddingTop: insets.top }}>
      <FlatList
        data={forSaleVehicles}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item, index }) => (
          <VehicleCard
            item={item}
            index={index}
            onPress={() =>
              router.push({
                pathname: "/vehicle/[id]",
                params: { id: String(item.id) },
              })
            }
          />
        )}
        ListHeaderComponent={listHeader}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingBottom: 32,
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#10b981"
          />
        }
        ListEmptyComponent={
          <View className="items-center justify-center py-12 px-4 rounded-3xl border border-white/6 bg-neutral-900/40">
            <View className="w-16 h-16 rounded-2xl bg-neutral-800 items-center justify-center mb-4">
              <Ionicons name="car-outline" size={30} color="#525252" />
            </View>
            <Text className="text-white text-base font-semibold mb-1">
              No vehicles listed yet
            </Text>
            <Text className="text-neutral-500 text-sm text-center leading-5">
              New inventory is added regularly. Pull down to refresh.
            </Text>
          </View>
        }
      />
    </View>
  );
}
