import { Text, View, ActivityIndicator, Pressable } from "react-native";
import { FlatList, Image } from "react-native";
import Animated, {
  FadeInDown,
  LinearTransition,
} from "react-native-reanimated";
import { useQuery } from "@tanstack/react-query";
import { getVehicles } from "@/services/vehicle";
import { useEffect } from "react";
import { useRouter } from "expo-router";

export default function CustomerHomeScreen() {
  const router = useRouter();
  const {
    data: response,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["vehicles"],
    queryFn: getVehicles,
  });

  const forSaleVehicles =
    response?.data?.filter((vehicle: any) => vehicle.status === "for_sale") ??
    [];

  console.log("Filtered Vehicles:", forSaleVehicles);
  // Use useEffect to log specific query states
  useEffect(() => {
    if (error) {
      console.error("❌ Query Error:", error);
    }
  }, [error]);

  // Log loading status
  if (isLoading) {
    console.log("⏳ Loading vehicles...");
  }

  const renderItem = ({ item, index }: { item: any; index: number }) => (
    <Animated.View
      entering={FadeInDown.delay(index * 100)
        .springify()
        .damping(12)}
      layout={LinearTransition.springify()}
      className="bg-neutral-900/60 rounded-3xl mb-4 overflow-hidden border border-white/5"
    >
      <Image
        source={{ uri: item.image_url }}
        className="w-full h-52"
        resizeMode="cover"
      />

      <View className="p-5">
        <View className="flex-row justify-between items-start mb-3">
          <View className="flex-1 pr-3">
            <Text className="text-2xl font-bold text-white tracking-tight">
              {item.brand}
            </Text>
            <Text className="text-base text-neutral-500 font-medium">
              {item.model}
            </Text>
          </View>
          <View className="px-2.5 py-1 rounded-md bg-neutral-800">
            <Text className="text-neutral-400 text-[10px] font-semibold uppercase tracking-wide">
              {item.status.replace("_", " ")}
            </Text>
          </View>
        </View>

        <Text className="text-emerald-400 text-2xl font-bold mb-4">
          ₱
          {Number(item.price).toLocaleString("en-PH", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}
        </Text>

        <View className="flex-row items-center justify-between pt-4 border-t border-white/5">
          <View className="flex-row gap-x-6">
            <View>
              <Text className="text-neutral-600 text-[10px] uppercase font-semibold tracking-wide mb-0.5">
                Transmission
              </Text>
              <Text className="text-neutral-200 font-medium text-sm">
                {item.transmission}
              </Text>
            </View>
            <View>
              <Text className="text-neutral-600 text-[10px] uppercase font-semibold tracking-wide mb-0.5">
                Body type
              </Text>
              <Text className="text-neutral-200 font-medium text-sm">
                {item.body_type}
              </Text>
            </View>
          </View>

          <Pressable
            onPress={() =>
              router.push({
                pathname: "/vehicle/[id]",
                params: { id: item.id.toString() },
              })
            }
            className="bg-emerald-400 px-5 py-2.5 rounded-xl active:scale-95"
          >
            <Text className="text-black text-xs font-bold uppercase tracking-wide">
              View
            </Text>
          </Pressable>
        </View>
      </View>
    </Animated.View>
  );

  if (isLoading) {
    return (
      <View className="flex-1 justify-center items-center bg-black">
        <ActivityIndicator size="large" color="#34d399" />
      </View>
    );
  }

  return (
    <View className="flex-1 px-5 pt-5 bg-black">
      <View className="mb-6">
        <Text className="text-emerald-400 text-[11px] font-semibold tracking-[2px] uppercase mb-1">
          Inventory
        </Text>
        <Text className="text-3xl font-bold text-white tracking-tight mb-1">
          Luxury inventory
        </Text>
        <Text className="text-sm text-neutral-500">
          Discover your next high-performance machine.
        </Text>
      </View>

      <FlatList
        data={forSaleVehicles} // Just use the array directly, no .data here!
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderItem}
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View className="items-center justify-center mt-16 px-8">
            <View className="w-14 h-14 rounded-full bg-neutral-900 border border-white/5 items-center justify-center mb-4">
              <Text className="text-2xl">🚗</Text>
            </View>
            <Text className="text-white text-base font-semibold mb-1">
              No vehicles listed
            </Text>
            <Text className="text-neutral-500 text-sm text-center">
              Check back soon — new inventory is added regularly.
            </Text>
          </View>
        }
      />
    </View>
  );
}
