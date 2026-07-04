import React, { useState } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMutation } from "@tanstack/react-query";
import { createPaymongoCheckout } from "@/services/paymongoApi";

export default function ReservationFlow() {
  const { id } = useLocalSearchParams(); // Captures the vehicle ID from the URL dynamically
  const router = useRouter(); // Expo Router navigation anchor

  const [currentStep, setCurrentStep] = useState(1);
  const [idPhoto, setIdPhoto] = useState<string | null>(null);

  const checkoutMutation = useMutation({
    mutationFn: () =>
      createPaymongoCheckout({
        vehicle_id: id,
        government_id: idPhoto as string,
      }),
    onSuccess: (data) => {
      if (data.checkout_url && data.checkout_session_id) {
        router.push({
          pathname: "/reservation/checkout",
          params: {
            url: data.checkout_url,
            checkoutSessionId: data.checkout_session_id,
            vehicleId: id as string,
          },
        });
      } else {
        Alert.alert(
          "Gateway Error",
          "Could not initialize checkout engine session."
        );
      }
    },
    onError: () => {
      Alert.alert(
        "Network Failure",
        "Unable to connect with transaction server."
      );
    },
  });

  const handlePickImage = () => {
    setIdPhoto("secure_upload_path_placeholder.jpg");
    Alert.alert("Success", "Government ID attached successfully.");
  };

  const handleProceedToPayment = () => {
    if (!idPhoto) {
      Alert.alert(
        "Required",
        "Please upload a valid government-issued ID to continue."
      );
      return;
    }
    setCurrentStep(2);
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-950">
      {/* Header Tracker */}
      <View className="px-6 py-4 border-b border-slate-900 bg-slate-900/40 flex-row justify-between items-center">
        <Text className="text-sm font-bold text-white">
          Unit Booking Reservation
        </Text>
        <Text className="text-xs font-mono text-slate-500 bg-slate-900 px-2.5 py-1 rounded-md">
          STEP {currentStep} OF 2
        </Text>
      </View>

      <ScrollView className="flex-1 px-6 pt-6">
        {currentStep === 1 ? (
          <View className="space-y-4">
            <Text className="text-base font-bold text-slate-100">
              Identity Verification
            </Text>
            <Pressable
              onPress={handlePickImage}
              className="w-full h-40 border border-dashed border-slate-800 rounded-xl bg-slate-900/40 justify-center items-center"
            >
              <Text className="text-xs text-slate-400">
                {idPhoto ? "✓ ID Attached" : "Tap to Upload Front of ID"}
              </Text>
            </Pressable>
          </View>
        ) : (
          <View className="space-y-4">
            <Text className="text-base font-bold text-slate-100">
              Securing Deposit
            </Text>
            <View className="bg-slate-900 p-4 rounded-xl border border-slate-800">
              <Text className="text-xs text-slate-400">
                Standard Holding Fee
              </Text>
              <Text className="text-xl font-mono font-bold text-emerald-400 mt-1">
                ₱5,000.00
              </Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Bottom Button Layout */}
      <View className="p-6 border-t border-slate-900 bg-slate-950">
        {currentStep === 1 ? (
          <Pressable
            onPress={handleProceedToPayment}
            className="w-full bg-indigo-600 py-3.5 rounded-xl items-center"
          >
            <Text className="text-sm font-semibold text-white">
              Proceed to Secure Payment
            </Text>
          </Pressable>
        ) : (
          <View className="flex-row gap-3">
            <Pressable
              onPress={() => setCurrentStep(1)}
              className="px-4 py-3.5 rounded-xl border border-slate-800"
            >
              <Text className="text-slate-400">Back</Text>
            </Pressable>
            <Pressable
              onPress={() => checkoutMutation.mutate()}
              disabled={checkoutMutation.isPending}
              className="flex-1 bg-emerald-500 py-3.5 rounded-xl items-center justify-center"
            >
              {checkoutMutation.isPending ? (
                <ActivityIndicator color="#020617" />
              ) : (
                <Text className="text-sm font-bold text-slate-950">
                  Authorize Downpayment
                </Text>
              )}
            </Pressable>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}
