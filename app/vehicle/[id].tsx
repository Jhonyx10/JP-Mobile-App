import { useLocalSearchParams, useRouter } from "expo-router";
import {
  Text,
  View,
  ActivityIndicator,
  ScrollView,
  Image,
  Pressable,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { getVehicleDetails } from "@/services/vehicle";
import DetailBackButton from "@/components/navigation/DetailBackButton";

const statusStyles: Record<
  string,
  { bg: string; text: string; dot: string; label: string }
> = {
  for_repair: {
    bg: "bg-amber-500/15",
    text: "text-amber-400",
    dot: "#fbbf24",
    label: "For Repair",
  },
  for_sale: {
    bg: "bg-emerald-500/15",
    text: "text-emerald-400",
    dot: "#34d399",
    label: "For Sale",
  },
  sold: {
    bg: "bg-neutral-500/15",
    text: "text-neutral-400",
    dot: "#a3a3a3",
    label: "Sold",
  },
  on_hold: {
    bg: "bg-violet-500/15",
    text: "text-violet-400",
    dot: "#a78bfa",
    label: "On Hold",
  },
  unavailable: {
    bg: "bg-neutral-500/15",
    text: "text-neutral-400",
    dot: "#737373",
    label: "Unavailable",
  },
};

const getStatusStyle = (status: string) =>
  statusStyles[status] ?? {
    bg: "bg-neutral-500/15",
    text: "text-neutral-400",
    dot: "#a3a3a3",
    label: status.replace(/_/g, " "),
  };

function formatListedDate(dateStr?: string | null) {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("en-PH", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function SpecCard({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value?: string | null;
}) {
  return (
    <View
      className="flex-1 min-w-[46%] rounded-2xl border border-white/6 bg-neutral-900/80 p-4"
      style={{ borderColor: "rgba(255,255,255,0.06)" }}
    >
      <View className="w-9 h-9 rounded-xl bg-neutral-800 items-center justify-center mb-3">
        <Ionicons name={icon} size={18} color="#10b981" />
      </View>
      <Text className="text-neutral-500 text-[10px] uppercase font-semibold tracking-wide mb-1">
        {label}
      </Text>
      <Text className="text-white text-sm font-semibold capitalize" numberOfLines={2}>
        {value || "—"}
      </Text>
    </View>
  );
}

export default function VehicleDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const {
    data: vehicle,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["vehicle", id],
    queryFn: () => getVehicleDetails(id),
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <View className="flex-1 bg-black">
        <DetailBackButton variant="bar" title="Vehicle details" />
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#10b981" />
          <Text className="text-neutral-500 text-sm mt-3">Loading vehicle...</Text>
        </View>
      </View>
    );
  }

  if (isError || !vehicle) {
    return (
      <View className="flex-1 bg-black">
        <DetailBackButton variant="bar" title="Vehicle details" />
        <View className="flex-1 items-center justify-center px-8">
          <View className="w-14 h-14 rounded-2xl bg-neutral-900 items-center justify-center mb-4">
            <Ionicons name="alert-circle-outline" size={28} color="#737373" />
          </View>
          <Text className="text-white font-semibold mb-1">Couldn't load this vehicle</Text>
          <Text className="text-neutral-500 text-sm text-center">
            Something went wrong. Please try again.
          </Text>
        </View>
      </View>
    );
  }

  const statusStyle = getStatusStyle(vehicle.status);
  const isReservable = vehicle.status === "for_sale";

  return (
    <View className="flex-1 bg-black">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero image */}
        <View className="relative">
          <DetailBackButton variant="overlay" />
          {vehicle?.image_url ? (
            <Image
              source={{ uri: vehicle.image_url }}
              className="w-full h-72"
              resizeMode="cover"
            />
          ) : (
            <View className="w-full h-72 bg-neutral-900 items-center justify-center">
              <Ionicons name="car-outline" size={48} color="#404040" />
              <Text className="text-neutral-600 text-sm mt-2">No image available</Text>
            </View>
          )}
          <LinearGradient
            colors={["transparent", "rgba(0,0,0,0.95)"]}
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 0,
              height: 160,
            }}
          />
          <View
            className="absolute left-0 right-0 px-5"
            style={{ bottom: 20 }}
          >
            <View className="flex-row items-center gap-2 mb-2">
              <View
                className={`px-2.5 py-1 rounded-full flex-row items-center gap-1.5 ${statusStyle.bg}`}
              >
                <View
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: statusStyle.dot }}
                />
                <Text
                  className={`text-[10px] font-bold uppercase ${statusStyle.text}`}
                >
                  {statusStyle.label}
                </Text>
              </View>
              <View className="px-2.5 py-1 rounded-full bg-black/50 border border-white/10">
                <Text className="text-neutral-300 text-[10px] font-mono">
                  {vehicle?.plate_number}
                </Text>
              </View>
            </View>
            <Text className="text-white text-3xl font-bold tracking-tight">
              {vehicle?.brand} {vehicle?.model}
            </Text>
            <Text className="text-neutral-400 text-sm capitalize mt-0.5">
              {vehicle?.body_type}
            </Text>
          </View>
        </View>

        <View className="px-5 -mt-1">
          {/* Price card */}
          {vehicle?.price ? (
            <View
              className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-4 mb-5"
            >
              <Text className="text-emerald-400/80 text-[10px] font-bold uppercase tracking-wider mb-1">
                Listing price
              </Text>
              <Text className="text-emerald-400 text-3xl font-bold">
                ₱
                {Number(vehicle.price).toLocaleString("en-PH", {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0,
                })}
              </Text>
              <Text className="text-neutral-500 text-xs mt-1">
                Reserve now to hold this unit
              </Text>
            </View>
          ) : (
            <View
              className="rounded-2xl border border-white/6 bg-neutral-900/60 p-4 mb-5"
              style={{ borderColor: "rgba(255,255,255,0.06)" }}
            >
              <Text className="text-neutral-400 text-sm">
                Price available on request
              </Text>
            </View>
          )}

          {/* Highlights */}
          <View className="flex-row gap-3 mb-6">
            <View className="flex-1 flex-row items-center gap-2 rounded-xl bg-neutral-900/80 border border-white/6 p-3">
              <Ionicons name="shield-checkmark" size={18} color="#34d399" />
              <Text className="text-neutral-300 text-xs flex-1">Inspected unit</Text>
            </View>
            <View className="flex-1 flex-row items-center gap-2 rounded-xl bg-neutral-900/80 border border-white/6 p-3">
              <Ionicons name="card" size={18} color="#38bdf8" />
              <Text className="text-neutral-300 text-xs flex-1">Secure checkout</Text>
            </View>
          </View>

          {/* Specifications */}
          <Text className="text-white font-semibold text-base mb-3">
            Specifications
          </Text>
          <View className="flex-row flex-wrap gap-3 mb-6">
            <SpecCard
              icon="flash-outline"
              label="Engine"
              value={vehicle?.engine_type}
            />
            <SpecCard
              icon="settings-outline"
              label="Transmission"
              value={vehicle?.transmission}
            />
            <SpecCard
              icon="shapes-outline"
              label="Body type"
              value={vehicle?.body_type}
            />
            <SpecCard
              icon="barcode-outline"
              label="Chassis"
              value={vehicle?.chassis_number}
            />
          </View>

          {/* Listing info */}
          <View
            className="rounded-2xl border border-white/6 bg-neutral-900/60 p-4"
            style={{ borderColor: "rgba(255,255,255,0.06)" }}
          >
            <View className="flex-row items-center gap-2 mb-2">
              <Ionicons name="calendar-outline" size={16} color="#737373" />
              <Text className="text-neutral-500 text-sm">Listed on</Text>
            </View>
            <Text className="text-white font-medium">
              {formatListedDate(vehicle.created_at)}
            </Text>
          </View>

          {!isReservable && (
            <View className="mt-4 rounded-xl bg-amber-500/10 border border-amber-500/20 px-4 py-3 flex-row items-start gap-2">
              <Ionicons name="information-circle-outline" size={18} color="#fbbf24" />
              <Text className="text-amber-200/90 text-xs flex-1 leading-5">
                This vehicle isn't currently available for online reservation.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Reserve CTA */}
      <View
        className="px-5 pt-4 border-t border-white/6 bg-black"
        style={{ paddingBottom: Math.max(insets.bottom, 16) }}
      >
        <Pressable
          disabled={!isReservable}
          onPress={() =>
            router.push({
              pathname: "/reservation/[id]",
              params: { id: vehicle.id.toString() },
            })
          }
          className="active:opacity-90"
        >
          {isReservable ? (
            <LinearGradient
              colors={["#34d399", "#10b981"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{
                borderRadius: 16,
                paddingVertical: 16,
                alignItems: "center",
                flexDirection: "row",
                justifyContent: "center",
                gap: 8,
              }}
            >
              <Ionicons name="calendar" size={20} color="#000" />
              <Text className="text-black font-bold text-base">
                Reserve this vehicle
              </Text>
            </LinearGradient>
          ) : (
            <View className="w-full py-4 rounded-2xl items-center bg-neutral-800">
              <Text className="font-bold text-base text-neutral-500">
                Not available for reservation
              </Text>
            </View>
          )}
        </Pressable>
      </View>
    </View>
  );
}
