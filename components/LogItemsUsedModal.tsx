import { useEffect, useState } from "react";
import { Modal, View, Text, Pressable, TextInput, ScrollView, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";

export interface ChosenItem {
  inventoryId: number;
  name: string;
  unit?: string;
}

interface LogItemsUsedModalProps {
  visible: boolean;
  serviceName: string;
  items: ChosenItem[];
  onClose: () => void;
  onSubmit: (payload: {
    notes: string;
    items: { inventory_id: number; quantity: number }[];
  }) => void;
  loading?: boolean;
}

export default function LogItemsUsedModal({
  visible,
  serviceName,
  items,
  onClose,
  onSubmit,
  loading,
}: LogItemsUsedModalProps) {
  // Keyed by inventoryId so each chosen item gets its own quantity input.
  const [quantities, setQuantities] = useState<Record<number, string>>({});
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!visible) {
      setQuantities({});
      setNotes("");
    }
  }, [visible]);

  const setQuantityFor = (inventoryId: number, value: string) =>
    setQuantities((prev) => ({ ...prev, [inventoryId]: value.replace(/[^0-9]/g, "") }));

  const enteredItems = items
    .map((item) => ({ item, quantity: Number(quantities[item.inventoryId] || 0) }))
    .filter((entry) => entry.quantity > 0);

  const isValid = enteredItems.length > 0;

  const handleSubmit = () => {
    if (!isValid) return;
    onSubmit({
      notes,
      items: enteredItems.map(({ item, quantity }) => ({
        inventory_id: item.inventoryId,
        quantity,
      })),
    });
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 bg-black/75 justify-end">
        <View className="bg-neutral-950 rounded-t-3xl border-t border-white/10 max-h-[85%]">
          {/* Header */}
          <View className="flex-row items-center justify-between px-5 pt-5 pb-4 border-b border-white/5">
            <View className="flex-1 pr-3">
              <Text className="text-emerald-400 text-[11px] font-semibold tracking-[2px] uppercase mb-1">
                Log materials
              </Text>
              <Text className="text-white text-lg font-bold" numberOfLines={1}>
                {serviceName}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              className="w-8 h-8 rounded-full bg-neutral-900 items-center justify-center"
            >
              <Ionicons name="close" size={18} color="#a3a3a3" />
            </Pressable>
          </View>

          <ScrollView className="px-5" contentContainerStyle={{ paddingVertical: 16 }}>
            {items.length === 0 ? (
              <Text className="text-neutral-500 text-sm text-center py-6">
                No chosen items found for this service.
              </Text>
            ) : (
              <View className="gap-3">
                <Text className="text-neutral-500 text-xs leading-5">
                  Enter how much of each item was actually used for this service.
                </Text>

                {items.map((item) => (
                  <View
                    key={item.inventoryId}
                    className="bg-neutral-900/60 rounded-2xl border border-white/5 p-3.5 flex-row items-center justify-between"
                  >
                    <View className="flex-1 pr-3">
                      <Text className="text-white text-sm font-medium">{item.name}</Text>
                      {item.unit ? (
                        <Text className="text-neutral-500 text-xs mt-0.5">Unit: {item.unit}</Text>
                      ) : null}
                    </View>
                    <TextInput
                      value={quantities[item.inventoryId] || ""}
                      onChangeText={(v) => setQuantityFor(item.inventoryId, v)}
                      keyboardType="number-pad"
                      placeholder="0"
                      placeholderTextColor="#525252"
                      className="bg-black border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm w-20 text-center"
                    />
                  </View>
                ))}

                <View className="mt-1">
                  <Text className="text-neutral-500 text-[10px] font-semibold uppercase tracking-wide mb-1.5">
                    Notes (optional)
                  </Text>
                  <TextInput
                    value={notes}
                    onChangeText={setNotes}
                    placeholder="e.g. Extra coat needed for scratches"
                    placeholderTextColor="#525252"
                    multiline
                    numberOfLines={2}
                    className="bg-neutral-900/60 border border-white/5 rounded-xl px-3 py-2.5 text-white text-sm"
                  />
                </View>
              </View>
            )}
          </ScrollView>

          {/* Footer */}
          <View className="px-5 pt-3 pb-6 border-t border-white/5">
            <Pressable
              onPress={handleSubmit}
              disabled={!isValid || loading}
              className={`py-4 rounded-2xl items-center ${
                isValid && !loading ? "bg-emerald-500" : "bg-neutral-800"
              }`}
            >
              {loading ? (
                <ActivityIndicator color="#020617" />
              ) : (
                <Text
                  className={`font-bold text-base ${
                    isValid ? "text-slate-950" : "text-neutral-500"
                  }`}
                >
                  Log materials used
                </Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
