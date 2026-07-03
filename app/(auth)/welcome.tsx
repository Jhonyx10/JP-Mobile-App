import React, { useEffect } from "react";
import { Text, View, Pressable, StatusBar, Image } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import CompanyLogo from "../../assets/images/company-logo.png"
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withRepeat,
  withSequence,
  withDelay,
} from "react-native-reanimated";

export default function WelcomeScreen() {
  const router = useRouter();

  // 1. Setup Shared Values for Animation States
  const logoOpacity = useSharedValue(0);
  const logoY = useSharedValue(-20);

  const emojiScale = useSharedValue(0);
  const emojiY = useSharedValue(0);

  const textOpacity = useSharedValue(0);
  const textY = useSharedValue(15);

  const buttonOpacity = useSharedValue(0);
  const buttonY = useSharedValue(30);

  // 2. Trigger Entry Animations on Mount
  useEffect(() => {
    logoOpacity.value = withTiming(1, { duration: 800 });
    logoY.value = withTiming(0, { duration: 800 });

    emojiScale.value = withSpring(1, { damping: 12, mass: 0.8 });
    // Infinite floating loop for the emoji
    emojiY.value = withRepeat(
      withSequence(
        withTiming(-6, { duration: 1750 }),
        withTiming(6, { duration: 1750 })
      ),
      -1, // Loop infinitely
      true // Alternate direction back and forth
    );

    textOpacity.value = withDelay(300, withTiming(1, { duration: 700 }));
    textY.value = withDelay(300, withTiming(0, { duration: 700 }));

    buttonOpacity.value = withDelay(600, withTiming(1, { duration: 700 }));
    buttonY.value = withDelay(600, withSpring(0, { damping: 15 }));
  }, []);

  // 3. Map Shared Values to Animated Styles
  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ translateY: logoY.value }],
  }));

  const emojiStyle = useAnimatedStyle(() => ({
    transform: [{ scale: emojiScale.value }, { translateY: emojiY.value }],
  }));

  const textStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
    transform: [{ translateY: textY.value }],
  }));

  const buttonStyle = useAnimatedStyle(() => ({
    opacity: buttonOpacity.value,
    transform: [{ translateY: buttonY.value }],
  }));

  return (
    <View className="flex-1 bg-slate-950 justify-between relative overflow-hidden">
      <StatusBar barStyle="light-content" backgroundColor="#020617" />

      {/* Decorative Blur Glows */}
      <View className="absolute -top-24 -right-12 w-72 h-72 rounded-full bg-indigo-500/15 blur-3xl" />
      <View className="absolute -bottom-16 -left-24 w-80 h-80 rounded-full bg-blue-600/10 blur-3xl" />

      <SafeAreaView
        className="flex-1 justify-between px-7 py-4 z-10"
        edges={["top", "bottom"]}
      >
        {/* --- LOGO SECTION --- */}
        <Animated.View style={logoStyle} className="items-center mt-6">
          <View className="w-14 h-14 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 justify-center items-center mb-3 shadow-lg shadow-indigo-500/20">
            <Image
              source={CompanyLogo}
              className="w-full h-full"
              resizeMode="contain" // Keeps aspect ratio perfect without stretching
            />
          </View>
          <Text className="text-slate-400 text-xs font-bold tracking-[0.3em] uppercase">
            JapanTrading APP
          </Text>
        </Animated.View>

        {/* --- FLOATING EMOJI --- */}
        <View className="flex-1 justify-center items-center max-h-[200px]">
          <Animated.View style={emojiStyle} className="w-40 h-40">
            <View className="absolute inset-0 rounded-full bg-white/20 blur-xl scale-[1.1]" />
            <Image
              source={CompanyLogo}
              className="w-full h-full"
              resizeMode="contain" // Keeps aspect ratio perfect without stretching
            />
          </Animated.View>
        </View>

        {/* --- HERO TEXT --- */}
        <Animated.View style={textStyle} className="mb-4">
          <Text className="text-white text-4xl font-extrabold text-center tracking-tight mb-3">
            Elevate Your Drive.
          </Text>
          <Text className="text-slate-400 text-[15px] leading-6 text-center px-3">
            Optimizing your workflows with seamless connectivity, real-time
            metrics, and smarter system architecture.
          </Text>
        </Animated.View>

        {/* --- BUTTONS --- */}
        <Animated.View style={buttonStyle} className="gap-3.5 mb-4">
          <Pressable
            onPress={() => router.push("/(auth)/register")}
            className="h-14 rounded-2xl bg-indigo-600 active:bg-indigo-700 active:scale-[0.99] justify-center items-center shadow-xl shadow-indigo-600/20 dynamic-transition"
          >
            <Text className="text-white text-base font-bold tracking-wide">
              Get Started
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.push("/(auth)/login")}
            className="h-14 rounded-2xl bg-transparent border-[1.5px] border-slate-800 active:bg-slate-800/40 active:border-slate-700 justify-center items-center dynamic-transition"
          >
            <Text className="text-slate-100 text-base font-semibold">
              Sign In
            </Text>
          </Pressable>
        </Animated.View>
      </SafeAreaView>
    </View>
  );
}
