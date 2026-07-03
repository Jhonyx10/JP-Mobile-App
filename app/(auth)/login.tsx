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
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { loginUser, logoutUser } from "../../services/auth";
import { isRoleAllowedOnMobile } from "../../constants/Roles";
import { useAuth } from "../../context/AuthContext";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import CompanyLogo from "../../assets/images/company-logo.png";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
} from "react-native-reanimated";

export default function LoginScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { signIn } = useAuth();
  const [loginError, setLoginError] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // --- Entry animation, mirrors WelcomeScreen's timing ---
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

const loginMutation = useMutation({
  mutationFn: loginUser,
  onSuccess: async (data) => {
    console.log("Login successful, data received:", data);

    // API returns "customer" directly, not an object { name: "..." }
   const role = data.user?.role;
    console.log("Extracted role from API:", role);

    if (!isRoleAllowedOnMobile(role)) {
      console.log("Role denied:", role);
      await logoutUser();
      setLoginError("This account isn't set up for the mobile app.");
      return;
    }

    console.log("Role allowed, signing in...");
    await signIn(data.access_token, data.user);
    console.log("signIn called successfully.");
  },
  onError: (error: any) => {
    console.error(
      "Login failed:",
      error.response?.data?.message || error.message
    );
  },
});

  const handleLogin = () => {
    loginMutation.mutate({ email, password });
  };

  return (
    <View className="flex-1 bg-slate-950 relative overflow-hidden">
      <StatusBar barStyle="light-content" backgroundColor="#020617" />

      {/* Decorative Blur Glows — matches WelcomeScreen */}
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
                Welcome back
              </Text>
              <Text className="text-slate-400 text-[15px] leading-6 text-center px-3 mb-8">
                Log in to manage sales, bookings, and repairs.
              </Text>

              <View className="gap-3.5">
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
                  <View className="flex-row justify-between items-center mb-2 ml-1 mr-1">
                    <Text className="text-slate-400 text-xs font-semibold tracking-wide uppercase">
                      Password
                    </Text>
                    <Pressable
                    //   onPress={() => router.push("/(auth)/forgot-password")}
                    >
                      <Text className="text-indigo-400 text-xs font-semibold">
                        Forgot?
                      </Text>
                    </Pressable>
                  </View>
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
              </View>
            </Animated.View>

            {/* --- BUTTONS --- */}
            <Animated.View style={buttonStyle} className="gap-3.5 mb-4 mt-8">
              <Pressable
                onPress={handleLogin}
                disabled={loginMutation.isPending}
                className="h-14 rounded-2xl bg-indigo-600 active:bg-indigo-700 active:scale-[0.99] justify-center items-center shadow-xl shadow-indigo-600/20 dynamic-transition"
              >
                <Text className="text-white text-base font-bold tracking-wide">
                  {loginMutation.isPending ? "Logging in..." : "Log In"}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => router.push("/(auth)/register")}
                className="h-14 rounded-2xl bg-transparent border-[1.5px] border-slate-800 active:bg-slate-800/40 active:border-slate-700 justify-center items-center dynamic-transition"
              >
                <Text className="text-slate-100 text-base font-semibold">
                  Create an account
                </Text>
              </Pressable>
            </Animated.View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}
