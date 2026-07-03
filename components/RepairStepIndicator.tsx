import { Text, View } from "react-native";

const STEPS = ["Vehicle", "Services", "Review"];

export function RepairStepIndicator({
  currentStep,
}: {
  currentStep: 1 | 2 | 3;
}) {
  return (
    <View className="mb-8">
      <View className="flex-row items-center">
        {STEPS.map((label, i) => {
          const stepNum = i + 1;
          const isFilled = stepNum <= currentStep;
          const isLast = i === STEPS.length - 1;
          return (
            <View key={label} className="flex-row items-center flex-1">
              <View
                className={`w-7 h-7 rounded-full items-center justify-center ${
                  isFilled ? "bg-emerald-400" : "bg-neutral-800"
                }`}
              >
                <Text
                  className={`text-xs font-bold ${
                    isFilled ? "text-black" : "text-neutral-500"
                  }`}
                >
                  {stepNum}
                </Text>
              </View>
              {!isLast && (
                <View
                  className={`flex-1 h-[1.5px] mx-1.5 ${
                    stepNum < currentStep ? "bg-emerald-400" : "bg-neutral-800"
                  }`}
                />
              )}
            </View>
          );
        })}
      </View>
      <View className="flex-row justify-between mt-2">
        {STEPS.map((label, i) => (
          <Text
            key={label}
            className={`text-[10px] font-medium ${
              i + 1 <= currentStep ? "text-emerald-400" : "text-neutral-600"
            }`}
            style={{
              width: 70,
              textAlign:
                i === 0 ? "left" : i === STEPS.length - 1 ? "right" : "center",
            }}
          >
            {label}
          </Text>
        ))}
      </View>
    </View>
  );
}
