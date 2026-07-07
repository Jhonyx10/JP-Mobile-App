import { Text, View, ActivityIndicator, TouchableOpacity, ScrollView } from "react-native";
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
interface Inventory {
  id: number;
  item_name: string;
  unit_price: string;
}

interface Service {
  id: number;
  name: string;
  base_price: string;
  required_worker_type: { name: string };
  item_category?: {
    name: string;
    inventories: Inventory[];
  };
}

export default function RepairServices() {
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [selectedItems, setSelectedItems] = useState<Record<number, number[]>>({});
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data, isLoading, error } = useQuery({
    queryKey: ["services"],
    queryFn: () => getServices(),
  });

  const toggleService = (id: number) => {
    setSelectedIds((prev) => {
      const isCurrentlySelected = prev.includes(id);

      if (isCurrentlySelected) {
        // Remove item selections if service is deselected
        setSelectedItems(prevItems => {
          const newItems = { ...prevItems };
          delete newItems[id];
          return newItems;
        });
        return prev.filter((i) => i !== id);
      }
      return [...prev, id];
    });
  };

  const toggleItem = (serviceId: number, itemId: number) => {
    setSelectedItems((prev) => {
      const serviceItems = prev[serviceId] || [];
      const updatedItems = serviceItems.includes(itemId)
        ? serviceItems.filter((id) => id !== itemId)
        : [...serviceItems, itemId];
      return { ...prev, [serviceId]: updatedItems };
    });
  };

  const handleContinue = async () => {
    // 1. Get existing data
    const existingData = await getRepairRegistration();

    if (existingData) {
      // 2. Update with the new service IDs and selected items
      const updatedData = {
        ...existingData,
        service_ids: selectedIds, // Now saving the array
        service_items: selectedItems, // Save item mappings
      };

      // 3. Save back to storage
      await saveRepairRegistration(updatedData);
      console.log("Updated storage with services and items:", updatedData);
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
        keyExtractor={(item: any) => item.id.toString()}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100 }}
        renderItem={({ item, index }: { item: Service; index: number }) => {
          const isSelected = selectedIds.includes(item.id);
          const hasItems = item.item_category?.inventories && item.item_category.inventories.length > 0;
          const serviceSelectedItems = selectedItems[item.id] || [];

          return (
            <Animated.View entering={FadeInDown.delay(index * 50).springify()}>
              <TouchableOpacity
                onPress={() => toggleService(item.id)}
                className={`p-4 rounded-2xl mb-3 border ${isSelected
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
                    className={`w-6 h-6 rounded-full items-center justify-center border ${isSelected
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

                {/* Render Items selection if service is selected and has items */}
                {isSelected && hasItems && (
                  <View className="mt-4 pt-4 border-t border-white/10">
                    <Text className="text-neutral-400 text-[11px] uppercase tracking-wider font-semibold mb-3">
                      Select {item.item_category?.name}
                    </Text>
                    {item.item_category?.inventories.map((inventory) => {
                      const isItemSelected = serviceSelectedItems.includes(inventory.id);
                      return (
                        <TouchableOpacity
                          key={inventory.id}
                          onPress={() => toggleItem(item.id, inventory.id)}
                          className={`flex-row justify-between items-center py-2.5 px-3 mb-2 rounded-xl border ${isItemSelected ? 'bg-white/10 border-white/20' : 'bg-black/20 border-white/5'}`}
                        >
                          <View className="flex-row items-center flex-1">
                            <View className={`w-4 h-4 rounded-[4px] border items-center justify-center mr-3 ${isItemSelected ? 'bg-emerald-400 border-emerald-400' : 'border-white/20'}`}>
                              {isItemSelected && <Text className="text-black text-[10px] font-bold">✓</Text>}
                            </View>
                            <Text className={`text-sm ${isItemSelected ? 'text-white' : 'text-neutral-400'}`}>
                              {inventory.item_name}
                            </Text>
                          </View>
                          <Text className={`text-xs font-medium ${isItemSelected ? 'text-emerald-300' : 'text-neutral-500'}`}>
                            +₱{Number(inventory.unit_price).toLocaleString("en-PH", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}
              </TouchableOpacity>
            </Animated.View>
          );
        }}
      />

      <View className="absolute bottom-6 left-5 right-5">
        <TouchableOpacity
          onPress={handleContinue}
          disabled={selectedIds.length === 0}
          className={`p-5 rounded-2xl items-center ${selectedIds.length > 0 ? "bg-emerald-400" : "bg-neutral-800"
            }`}
        >
          <Text
            className={`font-bold text-base ${selectedIds.length > 0 ? "text-black" : "text-neutral-500"
              }`}
          >
            Continue ({selectedIds.length} selected)
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
