import { Text, View } from "react-native";

type BarChartItem = {
  label: string;
  value: number;
  color?: string;
};

type SimpleBarChartProps = {
  data: BarChartItem[];
  accentColor?: string;
  emptyLabel?: string;
  maxBarHeight?: number;
};

export default function SimpleBarChart({
  data,
  accentColor = "#38bdf8",
  emptyLabel = "No data yet",
  maxBarHeight = 120,
}: SimpleBarChartProps) {
  const maxValue = Math.max(...data.map((item) => item.value), 1);

  if (data.length === 0 || data.every((item) => item.value === 0)) {
    return (
      <View className="h-32 items-center justify-center rounded-2xl bg-neutral-950/50 border border-white/5">
        <Text className="text-neutral-500 text-sm">{emptyLabel}</Text>
      </View>
    );
  }

  return (
    <View>
      <View className="flex-row items-end justify-between gap-2" style={{ height: maxBarHeight + 28 }}>
        {data.map((item) => {
          const barHeight = Math.max((item.value / maxValue) * maxBarHeight, item.value > 0 ? 8 : 0);
          const color = item.color ?? accentColor;

          return (
            <View key={item.label} className="flex-1 items-center justify-end">
              <Text className="text-neutral-400 text-[10px] font-semibold mb-1">{item.value}</Text>
              <View
                style={{
                  width: "100%",
                  maxWidth: 36,
                  height: barHeight,
                  backgroundColor: color,
                  borderRadius: 8,
                  opacity: item.value > 0 ? 1 : 0.2,
                }}
              />
              <Text
                className="text-neutral-500 text-[10px] mt-2 text-center"
                numberOfLines={1}
              >
                {item.label}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}
