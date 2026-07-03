import React, { useEffect, useState } from "react";
import {
  Text,
  View,
  Pressable,
  StatusBar,
  Image,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import CompanyLogo from "../../assets/images/company-logo.png";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
} from "react-native-reanimated";

export default function RegisterScreen() {
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // --- Entry animation, mirrors WelcomeScreen / LoginScreen timing ---
  const logoOpacity = useSharedValue(0);
  const logoY = useSharedValue(-20);

  const formOpacity = useSharedValue(0);
  const formY = useSharedValue(15);

  const buttonOpacity = useSharedValue(0);
  const buttonY = useSharedValue(30);

  useEffect(() => {
    logoOpacity.value = withTiming(1, { duration: 800 });
    logoY.value = withTiming(0, { duration: 800 });

    formOpacity.value = withDelay(300, withTiming(1, { duration: 700 }));
    formY.value = withDelay(300, withTiming(0, { duration: 700 }));

    buttonOpacity.value = withDelay(600, withTiming(1, { duration: 700 }));
    buttonY.value = withDelay(600, withTiming(0, { duration: 700 }));
  }, []);

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ translateY: logoY.value }],
  }));

  const formStyle = useAnimatedStyle(() => ({
    opacity: formOpacity.value,
    transform: [{ translateY: formY.value }],
  }));

  const buttonStyle = useAnimatedStyle(() => ({
    opacity: buttonOpacity.value,
    transform: [{ translateY: buttonY.value }],
  }));

  const passwordsMismatch =
    confirmPassword.length > 0 && password !== confirmPassword;

  const handleRegister = () => {
    // Hook this up to your auth/state manager
    console.log("Registering", { fullName, email, password });
  };

  return (
    <View className="flex-1 bg-slate-950 relative overflow-hidden">
      <StatusBar barStyle="light-content" backgroundColor="#020617" />

      {/* Decorative Blur Glows — matches WelcomeScreen / LoginScreen */}
      <View className="absolute -top-24 -right-12 w-72 h-72 rounded-full bg-indigo-500/15 blur-3xl" />
      <View className="absolute -bottom-16 -left-24 w-80 h-80 rounded-full bg-blue-600/10 blur-3xl" />

      <SafeAreaView className="flex-1 z-10" edges={["top", "bottom"]}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          className="flex-1"
        >
          <ScrollView
            contentContainerClassName="flex-1 justify-between px-7 py-4"
            keyboardShouldPersistTaps="handled"
          >
            {/* --- LOGO SECTION --- */}
            <Animated.View style={logoStyle} className="items-center mt-10">
              <View className="w-14 h-14 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 justify-center items-center mb-3 shadow-lg shadow-indigo-500/20">
                <Image
                  source={CompanyLogo}
                  className="w-full h-full"
                  resizeMode="contain"
                />
              </View>
              <Text className="text-slate-400 text-xs font-bold tracking-[0.3em] uppercase">
                JapanTrading APP
              </Text>
            </Animated.View>

            {/* --- HEADER + FORM --- */}
            <Animated.View style={formStyle} className="w-full">
              <Text className="text-white text-4xl font-extrabold text-center tracking-tight mb-2">
                Create account
              </Text>
              <Text className="text-slate-400 text-[15px] leading-6 text-center px-3 mb-8">
                Set up your profile to start managing sales, bookings, and
                repairs.
              </Text>

              <View className="gap-3.5">
                <View>
                  <Text className="text-slate-400 text-xs font-semibold tracking-wide uppercase mb-2 ml-1">
                    Full name
                  </Text>
                  <TextInput
                    value={fullName}
                    onChangeText={setFullName}
                    placeholder="Juan Dela Cruz"
                    placeholderTextColor="#64748b"
                    autoCapitalize="words"
                    className="h-14 rounded-2xl bg-slate-900 border-[1.5px] border-slate-800 px-4 text-slate-100 text-base focus:border-indigo-500"
                  />
                </View>

                <View>
                  <Text className="text-slate-400 text-xs font-semibold tracking-wide uppercase mb-2 ml-1">
                    Email
                  </Text>
                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    placeholder="you@example.com"
                    placeholderTextColor="#64748b"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    className="h-14 rounded-2xl bg-slate-900 border-[1.5px] border-slate-800 px-4 text-slate-100 text-base focus:border-indigo-500"
                  />
                </View>

                <View>
                  <Text className="text-slate-400 text-xs font-semibold tracking-wide uppercase mb-2 ml-1">
                    Password
                  </Text>
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    placeholder="••••••••"
                    placeholderTextColor="#64748b"
                    secureTextEntry
                    autoCapitalize="none"
                    className="h-14 rounded-2xl bg-slate-900 border-[1.5px] border-slate-800 px-4 text-slate-100 text-base focus:border-indigo-500"
                  />
                </View>

                <View>
                  <Text className="text-slate-400 text-xs font-semibold tracking-wide uppercase mb-2 ml-1">
                    Confirm password
                  </Text>
                  <TextInput
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    placeholder="••••••••"
                    placeholderTextColor="#64748b"
                    secureTextEntry
                    autoCapitalize="none"
                    className={`h-14 rounded-2xl bg-slate-900 border-[1.5px] px-4 text-slate-100 text-base focus:border-indigo-500 ${
                      passwordsMismatch
                        ? "border-red-500/70"
                        : "border-slate-800"
                    }`}
                  />
                  {passwordsMismatch && (
                    <Text className="text-red-400 text-xs mt-1.5 ml-1">
                      Passwords don't match.
                    </Text>
                  )}
                </View>
              </View>
            </Animated.View>

            {/* --- BUTTONS --- */}
            <Animated.View style={buttonStyle} className="gap-3.5 mb-4 mt-8">
              <Pressable
                onPress={handleRegister}
                disabled={passwordsMismatch}
                className={`h-14 rounded-2xl justify-center items-center shadow-xl shadow-indigo-600/20 dynamic-transition ${
                  passwordsMismatch
                    ? "bg-indigo-600/40"
                    : "bg-indigo-600 active:bg-indigo-700 active:scale-[0.99]"
                }`}
              >
                <Text className="text-white text-base font-bold tracking-wide">
                  Create account
                </Text>
              </Pressable>

              <Pressable
                onPress={() => router.push("/(auth)/login")}
                className="h-14 rounded-2xl bg-transparent border-[1.5px] border-slate-800 active:bg-slate-800/40 active:border-slate-700 justify-center items-center dynamic-transition"
              >
                <Text className="text-slate-100 text-base font-semibold">
                  Already have an account? Log in
                </Text>
              </Pressable>
            </Animated.View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}
