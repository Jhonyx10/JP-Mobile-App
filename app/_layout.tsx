import { useFonts } from "expo-font";
import { ActivityIndicator, View } from "react-native";
import {
  Stack,
  Redirect,
  usePathname,
} from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import "react-native-reanimated";
import "../global.css";
import { router } from "expo-router";
import { useColorScheme } from "@/components/useColorScheme";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider, useAuth } from "../context/AuthContext";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 1000 * 60 * 5, // Data stays fresh for 5 minutes
    },
  },
});

export { ErrorBoundary } from "expo-router";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <RootLayoutNav />
      </AuthProvider>
    </QueryClientProvider>
  );
}

function RootLayoutNav() {
  const { isAuthenticated, isLoading, user } = useAuth();
  const pathname = usePathname();

  const [loaded, error] = useFonts({
    SpaceMono: require("../assets/fonts/SpaceMono-Regular.ttf"),
  });

  const publicRoutes = ["/onboarding", "/welcome", "/login", "/register"];
  const inAuthGroup = publicRoutes.includes(pathname);

  // 1. Splash Screen Logic (Keep as is)
  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync();
  }, [loaded]);

  // 2. Navigation Logic (The FIX)
  useEffect(() => {
    // Only run logic after loading is complete
    if (isLoading || !loaded) return;

    if (!isAuthenticated && !inAuthGroup) {
      // Redirect to onboarding if not logged in and not on a public route
      router.replace("/onboarding");
    } else if (isAuthenticated && inAuthGroup) {
      // Redirect to home if logged in and trying to access auth pages
      const target = user?.role === "worker" ? "/(worker)" : "/(customer)";
      router.replace(target as any);
    }
  }, [isAuthenticated, isLoading, loaded, inAuthGroup, user?.role]);

  // 3. Loading State (Keep as is)
  if (!loaded || isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  // 4. Return the stack directly
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(worker)" />
      <Stack.Screen name="(customer)" />
      <Stack.Screen
        name="repair-jobs/[id]"
        options={{ title: "Repair Details" }}
      />
      <Stack.Screen name="repair-jobs/book-repair" />
      <Stack.Screen name="repair-jobs/repair-services" />
      <Stack.Screen name="repair-jobs/preview-data" />
    </Stack>
  );
}