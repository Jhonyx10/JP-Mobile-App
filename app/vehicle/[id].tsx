import { useLocalSearchParams, useRouter } from "expo-router";
import {
  Text,
  View,
  ActivityIndicator,
  ScrollView,
  Image,
  Pressable,
} from "react-native";
import { useQuery } from "@tanstack/react-query";
import { getVehicleDetails } from "@/services/vehicle";

const statusStyles: Record<string, { bg: string; text: string }> = {
  for_repair: { bg: "bg-amber-500/15", text: "text-amber-400" },
  for_sale: { bg: "bg-emerald-500/15", text: "text-emerald-400" },
  sold: { bg: "bg-neutral-500/15", text: "text-neutral-400" },
};

const getStatusStyle = (status: string) =>
  statusStyles[status] ?? { bg: "bg-neutral-500/15", text: "text-neutral-400" };

export default function VehicleDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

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
      <View className="flex-1 items-center justify-center bg-black">
        <ActivityIndicator size="large" color="#f59e0b" />
      </View>
    );
  }

  if (isError || !vehicle) {
    return (
      <View className="flex-1 items-center justify-center bg-black px-8">
        <Text className="text-white font-medium mb-1">
          Couldn't load this vehicle
        </Text>
        <Text className="text-neutral-500 text-sm text-center">
          Something went wrong. Please try again.
        </Text>
      </View>
    );
  }

  const statusStyle = getStatusStyle(vehicle.status);
  const isReservable = vehicle.status === "for_sale";

  return (
    <View className="flex-1 bg-black">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 20, paddingBottom: 24 }}
      >
        {/* Image */}
        <View className="rounded-3xl overflow-hidden border border-white/5 bg-neutral-900/60">
          {vehicle.image_url ? (
            <Image
              source={{ uri: vehicle.image_url }}
              className="w-full h-56"
              resizeMode="cover"
            />
          ) : (
            <View className="w-full h-44 items-center justify-center">
              <Text className="text-neutral-600">No image available</Text>
            </View>
          )}
        </View>

        {/* Title + status */}
        <View className="flex-row justify-between items-start mt-5">
          <View className="flex-1 pr-3">
            <Text className="text-white text-2xl font-bold tracking-tight">
              {vehicle.brand} {vehicle.model}
            </Text>
            <Text className="text-neutral-500 text-sm mt-0.5">
              {vehicle.body_type}
            </Text>
          </View>
          <View className={`px-2.5 py-1 rounded-full ${statusStyle.bg}`}>
            <Text
              className={`text-[10px] font-semibold uppercase tracking-wide ${statusStyle.text}`}
            >
              {vehicle.status.replace("_", " ")}
            </Text>
          </View>
        </View>

        {/* Price, if listed for sale */}
        {vehicle.price && (
          <Text className="text-emerald-400 text-3xl font-bold mt-3">
            ₱
            {Number(vehicle.price).toLocaleString("en-PH", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </Text>
        )}

        {/* Plate chip */}
        <View className="bg-neutral-900 border border-dashed border-white/15 px-3 py-1.5 rounded-lg self-start mt-4">
          <Text className="text-amber-400 text-xs font-semibold tracking-widest">
            {vehicle.plate_number}
          </Text>
        </View>

        {/* Specs */}
        <Text className="text-neutral-500 text-[11px] font-semibold tracking-[2px] uppercase mt-8 mb-3">
          Specifications
        </Text>
        <View className="bg-neutral-900/60 rounded-2xl border border-white/5 p-4 gap-y-3">
          <SpecRow label="Engine type" value={vehicle.engine_type} />
          <SpecRow label="Transmission" value={vehicle.transmission} />
          <SpecRow label="Chassis number" value={vehicle.chassis_number} />
        </View>

        {/* Meta */}
        <Text className="text-neutral-600 text-xs mt-6">
          Listed{" "}
          {new Date(vehicle.created_at).toLocaleDateString("en-PH", {
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </Text>

        {!isReservable && (
          <Text className="text-neutral-600 text-xs text-center mt-4">
            This vehicle isn't currently available for reservation.
          </Text>
        )}
      </ScrollView>

      {/* Reserve CTA */}
      <View className="p-5 pt-4 border-t border-white/5 bg-black">
        <Pressable
          disabled={!isReservable}
          onPress={() =>
            router.push({
              pathname: "/reservation/[id]",
              params: { id: vehicle.id.toString() },
            })
          }
          className={`w-full py-4 rounded-2xl items-center ${
            isReservable ? "bg-emerald-400" : "bg-neutral-800"
          }`}
        >
          <Text
            className={`font-bold text-base ${
              isReservable ? "text-black" : "text-neutral-500"
            }`}
          >
            Reserve this vehicle
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

function SpecRow({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row justify-between items-center py-1">
      <Text className="text-neutral-500 text-sm">{label}</Text>
      <Text className="text-white text-sm font-medium">{value}</Text>
    </View>
  );
}
