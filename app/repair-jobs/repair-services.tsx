import { Text, View, ActivityIndicator, TouchableOpacity } from "react-native";
import { useQuery } from "@tanstack/react-query";
import Animated, { FadeInDown } from "react-native-reanimated";
import { getServices } from "@/services/services";
import { useState } from "react";
import {
  getRepairRegistration,
  saveRepairRegistration,
} from "@/services/repairRegistration";
import { useRouter } from "expo-router";
import { RepairStepIndicator } from "@/components/RepairStepIndicator";
import DetailBackButton from "@/components/navigation/DetailBackButton";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// Assuming the interface is defined as you provided
interface Service {
  id: number;
  name: string;
  base_price: string;
  required_worker_type: { name: string };
}

export default function RepairServices() {
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data, isLoading, error } = useQuery({
    queryKey: ["services"],
    queryFn: () => getServices(),
  });

  const toggleService = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleContinue = async () => {
    // 1. Get existing data
    const existingData = await getRepairRegistration();

    if (existingData) {
      // 2. Update with the new service IDs
      const updatedData = {
        ...existingData,
        service_ids: selectedIds, // Now saving the array
      };

      // 3. Save back to storage
      await saveRepairRegistration(updatedData);
      console.log("Updated storage with services:", updatedData);
      router.push("/repair-jobs/preview-data");
    }
  };

  if (isLoading)
    return (
      <View className="flex-1 bg-black" style={{ paddingTop: insets.top + 8 }}>
        <View className="px-5">
          <DetailBackButton variant="inline" />
        </View>
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#f59e0b" />
        </View>
      </View>
    );
  if (error)
    return (
      <View className="flex-1 bg-black" style={{ paddingTop: insets.top + 8 }}>
        <View className="px-5">
          <DetailBackButton variant="inline" />
        </View>
        <View className="flex-1 items-center justify-center px-8">
          <Text className="text-white font-medium mb-1">
            Couldn't load services
          </Text>
          <Text className="text-neutral-500 text-sm text-center">
            Check your connection and try again.
          </Text>
        </View>
      </View>
    );

  return (
    <View className="flex-1 bg-black" style={{ paddingTop: insets.top + 8 }}>
      <View className="px-5">
        <DetailBackButton variant="inline" />
        <RepairStepIndicator currentStep={2} />

      <Text className="text-emerald-400 text-[11px] font-semibold tracking-[2px] uppercase mb-1">
        Step 2 of 3
      </Text>
      <Text className="text-3xl font-bold text-white mb-1 tracking-tight">
        Choose services
      </Text>
      <Text className="text-neutral-500 mb-5">
        Select everything this repair needs.
      </Text>
      </View>

      <Animated.FlatList
        data={data}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100 }}
        renderItem={({ item, index }: { item: Service; index: number }) => {
          const isSelected = selectedIds.includes(item.id);

          return (
            <Animated.View entering={FadeInDown.delay(index * 50).springify()}>
              <TouchableOpacity
                onPress={() => toggleService(item.id)}
                className={`p-4 rounded-2xl mb-3 border ${
                  isSelected
                    ? "bg-emerald-500/10 border-emerald-400"
                    : "bg-neutral-900/60 border-white/5"
                }`}
              >
                <View className="flex-row justify-between items-center">
                  <View className="flex-1 pr-3">
                    <Text className="text-white text-base font-semibold">
                      {item.name}
                    </Text>
                    <Text className="text-neutral-500 text-xs mt-0.5">
                      {item.required_worker_type.name.replace("_", " ")}
                    </Text>
                  </View>
                  <View
                    className={`w-6 h-6 rounded-full items-center justify-center border ${
                      isSelected
                        ? "bg-emerald-400 border-emerald-400"
                        : "border-white/15"
                    }`}
                  >
                    {isSelected && (
                      <Text className="text-black text-xs font-bold">✓</Text>
                    )}
                  </View>
                </View>
                <Text className="text-neutral-300 font-medium mt-2">
                  ₱
                  {Number(item.base_price).toLocaleString("en-PH", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </Text>
              </TouchableOpacity>
            </Animated.View>
          );
        }}
      />

      <View className="absolute bottom-6 left-5 right-5">
        <TouchableOpacity
          onPress={handleContinue}
          disabled={selectedIds.length === 0}
          className={`p-5 rounded-2xl items-center ${
            selectedIds.length > 0 ? "bg-emerald-400" : "bg-neutral-800"
          }`}
        >
          <Text
            className={`font-bold text-base ${
              selectedIds.length > 0 ? "text-black" : "text-neutral-500"
            }`}
          >
            Continue ({selectedIds.length} selected)
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
