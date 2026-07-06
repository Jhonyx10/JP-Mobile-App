import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type DetailBackButtonProps = {
  /** overlay = on hero images; bar = fixed header; inline = top of scroll content */
  variant?: "overlay" | "bar" | "inline";
  title?: string;
  subtitle?: string;
  accentColor?: string;
};

export default function DetailBackButton({
  variant = "inline",
  title,
  subtitle,
  accentColor = "#ffffff",
}: DetailBackButtonProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(customer)");
    }
  };

  if (variant === "overlay") {
    return (
      <Pressable
        onPress={handleBack}
        accessibilityRole="button"
        accessibilityLabel="Go back"
        style={{
          position: "absolute",
          top: insets.top + 8,
          left: 16,
          zIndex: 20,
        }}
        className="h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/55 active:opacity-80"
      >
        <Ionicons name="chevron-back" size={22} color="#fff" />
      </Pressable>
    );
  }

  if (variant === "bar") {
    return (
      <View
        className="border-b border-white/6 bg-black"
        style={{ paddingTop: insets.top + 4, paddingBottom: 12 }}
      >
        <View className="flex-row items-center px-4">
          <Pressable
            onPress={handleBack}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            className="mr-3 flex-row items-center gap-0.5 rounded-xl px-1 py-1 active:opacity-70"
          >
            <Ionicons name="chevron-back" size={24} color={accentColor} />
            <Text style={{ color: accentColor }} className="text-sm font-semibold">
              Back
            </Text>
          </Pressable>
          {title ? (
            <View className="flex-1 min-w-0">
              <Text className="text-white font-semibold text-base" numberOfLines={1}>
                {title}
              </Text>
              {subtitle ? (
                <Text className="text-neutral-500 text-xs mt-0.5" numberOfLines={1}>
                  {subtitle}
                </Text>
              ) : null}
            </View>
          ) : null}
        </View>
      </View>
    );
  }

  return (
    <Pressable
      onPress={handleBack}
      accessibilityRole="button"
      accessibilityLabel="Go back"
      className="mb-4 flex-row items-center gap-0.5 self-start rounded-xl px-1 py-1 active:opacity-70"
    >
      <Ionicons name="chevron-back" size={22} color="#a3a3a3" />
      <Text className="text-neutral-400 text-sm font-medium">Back</Text>
    </Pressable>
  );
}
