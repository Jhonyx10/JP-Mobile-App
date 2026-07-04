// app/_layout.tsx
import { useFonts } from "expo-font";
import { ActivityIndicator, View } from "react-native";
import { Stack, usePathname, router } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { getEcho, disconnectEcho } from "@/services/echo";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { AuthProvider, useAuth } from "../context/AuthContext";
import { RepairAlertProvider } from "../context/RepairAlertContext";
import "react-native-reanimated";
import "../global.css";

export { ErrorBoundary } from "expo-router";
// 1. Properly instantiate the global client container outside the react tree scope
const clientInstance = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 1000 * 60 * 5, // Data stays fresh for 5 minutes
    },
  },
});

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <QueryClientProvider client={clientInstance}>
      <AuthProvider>
        <RepairAlertProvider>
          <RootLayoutNav />
        </RepairAlertProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

function RootLayoutNav() {
  const { isAuthenticated, isLoading, user } = useAuth();
  const queryClient = useQueryClient(); // This works safely now because it is a child of the provider!
  const pathname = usePathname();

  const [loaded, error] = useFonts({
    SpaceMono: require("../assets/fonts/SpaceMono-Regular.ttf"),
  });

  const publicRoutes = ["/onboarding", "/welcome", "/login", "/register"];
  const inAuthGroup = publicRoutes.includes(pathname);

  // Real-time listeners — initialized lazily so a bad Echo config won't crash the app
  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      disconnectEcho();
      return;
    }

    let mounted = true;
    let userChannel: { stopListening: (event: string) => void } | null = null;

    (async () => {
      try {
        const echo = await getEcho();
        if (!echo || !mounted) return;

        const currentUserId = user.id;

        userChannel = echo
          .private(`App.Models.User.${currentUserId}`)
          .listen(".repair.payment.received", (data: { repair_job_id?: number }) => {
            console.log("Repair payment event received:", data);

            if (data.repair_job_id) {
              queryClient.invalidateQueries({
                queryKey: ["repairJob", Number(data.repair_job_id)],
              });
            }

            queryClient.invalidateQueries({ queryKey: ["my-repairs"] });
          });
      } catch (error) {
        console.warn("Echo initialization failed:", error);
      }
    })();

    return () => {
      mounted = false;
      userChannel?.stopListening(".repair.payment.received");
      disconnectEcho();
    };
  }, [isAuthenticated, user?.id, queryClient]);

  // 2. Splash Screen Exception Handlers
  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync();
  }, [loaded]);

  // 3. Navigation Routing Gate Logic
  useEffect(() => {
    if (isLoading || !loaded) return;

    if (!isAuthenticated && !inAuthGroup) {
      router.replace("/onboarding");
    } else if (isAuthenticated && inAuthGroup) {
      const target = user?.role === "worker" ? "/(worker)" : "/(customer)";
      router.replace(target as any);
    }
  }, [isAuthenticated, isLoading, loaded, inAuthGroup, user?.role]);

  // 4. Loading fallback view
  if (!loaded || isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: '#000' }}>
        <ActivityIndicator size="large" color="#f59e0b" />
      </View>
    );
  }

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
      <Stack.Screen name="vehicle/[id]" />
      <Stack.Screen name="reservation/[id]" />
      <Stack.Screen name="reservation/checkout" />
    </Stack>
  );
}