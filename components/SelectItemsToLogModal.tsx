import { useEffect, useMemo, useState } from "react";
import { Modal, View, Text, Pressable, TextInput, ScrollView, ActivityIndicator, FlatList } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { getInventories } from "@/services/inventory";

type Row = { key: string; inventoryId: number | null; quantity: string };

const emptyRow = (): Row => ({
  key: Math.random().toString(36).slice(2),
  inventoryId: null,
  quantity: "",
});

interface SelectItemsToLogModalProps {
  visible: boolean;
  serviceName: string;
  onClose: () => void;
  onSubmit: (payload: {
    notes: string;
    items: { inventory_id: number; quantity: number }[];
  }) => void;
  loading?: boolean;
}

// Used only the first time materials are logged for a service — once items
// exist, the simpler LogItemsUsedModal (quantity-only, no picker) takes over.
export default function SelectItemsToLogModal({
  visible,
  serviceName,
  onClose,
  onSubmit,
  loading,
}: SelectItemsToLogModalProps) {
  const [rows, setRows] = useState<Row[]>([emptyRow()]);
  const [notes, setNotes] = useState("");
  const [pickerForRow, setPickerForRow] = useState<string | null>(null);

  const { data: inventories = [], isLoading: inventoriesLoading } = useQuery({
    queryKey: ["inventories"],
    queryFn: getInventories,
    enabled: visible,
  });

  useEffect(() => {
    if (!visible) {
      setRows([emptyRow()]);
      setNotes("");
      setPickerForRow(null);
    }
  }, [visible]);

  const selectedIds = useMemo(
    () => rows.map((r) => r.inventoryId).filter((id): id is number => id !== null),
    [rows]
  );

  const addRow = () => setRows((prev) => [...prev, emptyRow()]);

  const removeRow = (key: string) =>
    setRows((prev) => (prev.length === 1 ? prev : prev.filter((r) => r.key !== key)));

  const updateRow = (key: string, patch: Partial<Row>) =>
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  const isValid =
    rows.length > 0 &&
    rows.every((r) => r.inventoryId !== null && Number(r.quantity) > 0);

  const handleSubmit = () => {
    if (!isValid) return;
    onSubmit({
      notes,
      items: rows.map((r) => ({
        inventory_id: r.inventoryId as number,
        quantity: Number(r.quantity),
      })),
    });
  };

  const inventoryById = (id: number | null) =>
    inventories.find((inv) => inv.id === id);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 bg-black/75 justify-end">
        <View className="bg-neutral-950 rounded-t-3xl border-t border-white/10 max-h-[85%]">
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
            {inventoriesLoading ? (
              <View className="items-center py-8">
                <ActivityIndicator color="#34d399" />
              </View>
            ) : (
              <View className="gap-3">
                {rows.map((row, index) => {
                  const inv = inventoryById(row.inventoryId);
                  return (
                    <View
                      key={row.key}
                      className="bg-neutral-900/60 rounded-2xl border border-white/5 p-3"
                    >
                      <View className="flex-row items-center justify-between mb-2">
                        <Text className="text-neutral-500 text-[10px] font-semibold uppercase tracking-wide">
                          Item {index + 1}
                        </Text>
                        {rows.length > 1 && (
                          <Pressable onPress={() => removeRow(row.key)}>
                            <Ionicons name="trash-outline" size={16} color="#f87171" />
                          </Pressable>
                        )}
                      </View>

                      <Pressable
                        onPress={() => setPickerForRow(row.key)}
                        className="bg-black border border-white/10 rounded-xl px-3 py-3 flex-row items-center justify-between"
                      >
                        <Text
                          className={inv ? "text-white text-sm flex-1 pr-2" : "text-neutral-500 text-sm flex-1 pr-2"}
                          numberOfLines={1}
                        >
                          {inv ? `${inv.item_name}${inv.sku ? ` (${inv.sku})` : ""}` : "Select item"}
                        </Text>
                        <Ionicons name="chevron-down" size={16} color="#737373" />
                      </Pressable>

                      {inv && (
                        <Text className="text-neutral-600 text-[11px] mt-1.5">
                          In stock: {inv.quantity_in_stock} {inv.unit ?? ""}
                        </Text>
                      )}

                      <View className="mt-2.5">
                        <Text className="text-neutral-500 text-[10px] font-semibold uppercase tracking-wide mb-1.5">
                          Quantity used
                        </Text>
                        <TextInput
                          value={row.quantity}
                          onChangeText={(v) => updateRow(row.key, { quantity: v.replace(/[^0-9]/g, "") })}
                          keyboardType="number-pad"
                          placeholder="0"
                          placeholderTextColor="#525252"
                          className="bg-black border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm"
                        />
                      </View>
                    </View>
                  );
                })}

                <Pressable
                  onPress={addRow}
                  className="flex-row items-center justify-center gap-1.5 border border-dashed border-white/15 rounded-xl py-3"
                >
                  <Ionicons name="add" size={16} color="#34d399" />
                  <Text className="text-emerald-400 text-sm font-semibold">Add another item</Text>
                </Pressable>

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

      <Modal
        visible={pickerForRow !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerForRow(null)}
      >
        <Pressable
          className="flex-1 bg-black/80 justify-end"
          onPress={() => setPickerForRow(null)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            className="bg-neutral-950 rounded-t-3xl border-t border-white/10 max-h-[70%] px-5 pt-5 pb-6"
          >
            <Text className="text-white text-base font-bold mb-3">Select an item</Text>
            <FlatList
              data={inventories.filter(
                (inv) =>
                  !selectedIds.includes(inv.id) ||
                  inv.id === rows.find((r) => r.key === pickerForRow)?.inventoryId
              )}
              keyExtractor={(item) => item.id.toString()}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => {
                    if (pickerForRow) updateRow(pickerForRow, { inventoryId: item.id });
                    setPickerForRow(null);
                  }}
                  className="flex-row items-center justify-between py-3 border-b border-white/5"
                >
                  <View className="flex-1 pr-3">
                    <Text className="text-white text-sm font-medium">{item.item_name}</Text>
                    <Text className="text-neutral-500 text-xs mt-0.5">
                      {item.sku ?? "No SKU"} · {item.quantity_in_stock} {item.unit ?? ""} in stock
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color="#525252" />
                </Pressable>
              )}
              ListEmptyComponent={
                <Text className="text-neutral-500 text-sm text-center py-6">
                  No more items available
                </Text>
              }
            />
          </Pressable>
        </Pressable>
      </Modal>
    </Modal>
  );
}
