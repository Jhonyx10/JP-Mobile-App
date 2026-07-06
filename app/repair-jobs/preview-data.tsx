import {
  getRepairRegistration,
  clearRepairRegistration,
} from "@/services/repairRegistration";
import { StoredRepairRegistrationData } from "@/types/registrationData";
import * as SecureStore from "expo-secure-store";
import { registerVehicle } from "@/services/vehicle";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import * as FileSystem from "expo-file-system/legacy";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  ScrollView,
  Text,
  View,
  TouchableOpacity,
} from "react-native";
import { useRouter } from "expo-router";
import { RepairStepIndicator } from "@/components/RepairStepIndicator";
import DetailBackButton from "@/components/navigation/DetailBackButton";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function PreviewDataScreen() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [regData, setRegData] = useState<StoredRepairRegistrationData | null>(
    null
  );
  const [loading, setLoading] = useState(true);

  // All hooks MUST be here, before any conditional logic
  const mutation = useMutation({
    mutationFn: (data: { formData: any; imageUri: string | null }) =>
      registerVehicle(data.formData, data.imageUri),
    onSuccess: () => {
      clearRepairRegistration();
      queryClient.invalidateQueries({ queryKey: ["my-repairs"] });
      router.push("/two");
    },
    onError: (error: any) => {
      // 1. Check if the server responded (4xx or 5xx)
      if (error.response) {
        console.log("--- Server Rejected Request ---");
        console.log("Status:", error.response.status);
        console.log("Data:", JSON.stringify(error.response.data, null, 2));

        // If Laravel validation fails, the errors are here:
        if (error.response.data.errors) {
          console.log("Validation Errors:", error.response.data.errors);
        }
      }
      // 2. Check if the request was made but no response was received
      else if (error.request) {
        console.log("No response received from server:", error.request);
      }
      // 3. Something else happened
      else {
        console.log("Error setting up request:", error.message);
      }
    },
  });

  useEffect(() => {
    const initData = async () => {
      setLoading(true);
      const hasClearedCache = await SecureStore.getItemAsync(
        "has_cleared_cache"
      );
      if (!hasClearedCache) {
        await clearRepairRegistration();
        await SecureStore.setItemAsync("has_cleared_cache", "true");
      }
      const data = await getRepairRegistration();
      setRegData(data);
      setLoading(false);
    };
    initData();
  }, []);

  useEffect(() => {
    const checkFile = async () => {
      if (regData?.image) {
        const fileInfo = await FileSystem.getInfoAsync(regData.image);
        if (!fileInfo.exists) console.warn("File missing:", regData.image);
      }
    };
    checkFile();
  }, [regData?.image]);

  // Derived state (No hooks here, just logic)
  const cachedServices = queryClient.getQueryData<any[]>(["services"]) || [];
  const selectedServices = cachedServices.filter((s: any) =>
    regData?.service_ids?.includes(s.id)
  );
  const totalEstimatedAmount = selectedServices.reduce(
    (sum, service) => sum + parseFloat(service.base_price || 0),
    0
  );

  const handleRegister = () => {
    if (regData) {
      mutation.mutate({ formData: regData, imageUri: regData.image });
    }
  };

  // --- RENDERING SECTION ---
  // No hooks are called below this point.
  // We handle loading/empty states using conditional rendering in the return.

  if (loading) {
    return (
      <View className="flex-1 bg-black" style={{ paddingTop: insets.top + 8 }}>
        <View className="px-5">
          <DetailBackButton variant="inline" />
        </View>
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#f59e0b" />
        </View>
      </View>
    );
  }

  if (!regData) {
    return (
      <View className="flex-1 bg-black" style={{ paddingTop: insets.top + 8 }}>
        <View className="px-5">
          <DetailBackButton variant="inline" />
        </View>
        <View className="flex-1 items-center justify-center px-8">
          <Text className="text-white text-center">No registration found.</Text>
        </View>
      </View>
    );
  }
  return (
    <ScrollView
      className="flex-1 bg-black"
      contentContainerStyle={{ padding: 20, paddingTop: insets.top + 8, paddingBottom: 32 }}
    >
      <DetailBackButton variant="inline" />
      <RepairStepIndicator currentStep={3} />

      <Text className="text-emerald-400 text-[11px] font-semibold tracking-[2px] uppercase mb-1">
        Step 3 of 3
      </Text>
      <Text className="text-3xl font-bold text-white mb-6 tracking-tight">
        Review and confirm
      </Text>

      {/* Main Card */}
      <View className="bg-neutral-900/60 rounded-3xl border border-white/5 overflow-hidden mb-5">
        {/* Vehicle Image */}
        {regData.image ? (
          <Image
            key={regData.image}
            source={{ uri: regData.image }}
            className="w-full h-52"
            resizeMode="cover"
            onError={(e) => {
              console.error("Image Loading Error:", e.nativeEvent.error);
              console.log("Attempted URI:", regData.image);
            }}
          />
        ) : (
          <View className="w-full h-40 bg-neutral-900 items-center justify-center">
            <Text className="text-neutral-600">No image available</Text>
          </View>
        )}

        {/* Content Container */}
        <View className="p-5">
          <Text className="text-emerald-400 font-semibold text-[11px] tracking-[2px] uppercase mb-1">
            Vehicle info
          </Text>
          <Text className="text-white text-2xl font-bold mb-3 tracking-tight">
            {regData.brand} {regData.model}
          </Text>
          <View className="bg-black border border-dashed border-white/15 py-1.5 px-3 rounded-lg self-start mb-6">
            <Text className="text-emerald-400 text-xs font-semibold tracking-widest">
              {regData.plate_number}
            </Text>
          </View>

          {/* Services List */}
          <Text className="text-neutral-500 font-semibold text-[11px] tracking-[2px] uppercase mb-2">
            Availed services
          </Text>
          {selectedServices.map((service) => (
            <View
              key={service.id}
              className="flex-row justify-between py-3 border-b border-white/5"
            >
              <Text className="text-white text-[15px]">{service.name}</Text>
              <Text className="text-neutral-300 font-medium">
                ₱
                {Number(service.base_price).toLocaleString("en-PH", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </Text>
            </View>
          ))}
        </View>
      </View>

      {/* Total Amount Card */}
      <View className="bg-neutral-900/60 border border-white/5 p-6 rounded-3xl items-center mb-6">
        <Text className="text-neutral-500 uppercase tracking-[2px] text-[11px] mb-1.5">
          Initial estimated amount
        </Text>
        <Text className="text-emerald-400 text-4xl font-bold">
          ₱
          {Number(totalEstimatedAmount).toLocaleString("en-PH", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}
        </Text>
      </View>

      <TouchableOpacity
        onPress={handleRegister}
        disabled={mutation.isPending}
        className={`p-5 rounded-2xl items-center mb-10 ${
          mutation.isPending ? "bg-neutral-800" : "bg-emerald-400"
        }`}
      >
        <Text
          className={`font-bold text-base ${
            mutation.isPending ? "text-neutral-500" : "text-black"
          }`}
        >
          {mutation.isPending ? "Registering..." : "Confirm and register"}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}
