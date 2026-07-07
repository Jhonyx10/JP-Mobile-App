import React, { useState } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Alert,
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMutation } from "@tanstack/react-query";
import * as ImagePicker from "expo-image-picker";
import { createPaymongoCheckout } from "@/services/paymongoApi";
import DetailBackButton from "@/components/navigation/DetailBackButton";

export default function ReservationFlow() {
  const { id } = useLocalSearchParams(); // Captures the vehicle ID from the URL dynamically
  const router = useRouter(); // Expo Router navigation anchor

  const [currentStep, setCurrentStep] = useState(1);
  const [idPhoto, setIdPhoto] = useState<string | null>(null);

  const checkoutMutation = useMutation({
    mutationFn: () => {
      const data = new FormData();
      data.append("vehicle_id", String(id));

      if (idPhoto) {
        const filename = idPhoto.split("/").pop() || "id_card.jpg";
        const match = /\.(\w+)$/.exec(filename);
        const ext = match ? match[1] : "jpg";
        const type = `image/${ext === "jpg" ? "jpeg" : ext}`;

        data.append("government_id", {
          uri: idPhoto,
          name: filename,
          type: type,
        } as any);
      }

      return createPaymongoCheckout(data);
    },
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

  const handlePickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Permission Required",
        "Sorry, we need camera roll permissions to upload your ID!"
      );
      return;
    }

    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.5,
    });

    if (!result.canceled) {
      setIdPhoto(result.assets[0].uri);
      Alert.alert("Success", "Government ID attached successfully.");
    }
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
    <SafeAreaView className="flex-1 bg-black" edges={["bottom"]}>
      <DetailBackButton
        variant="bar"
        title="Unit Booking Reservation"
        subtitle={`Step ${currentStep} of 2`}
        accentColor="#a5b4fc"
      />

      <ScrollView className="flex-1 px-6 pt-6">
        {currentStep === 1 ? (
          <View className="space-y-4">
            <Text className="text-base font-bold text-slate-100">
              Identity Verification
            </Text>
            <Pressable
              onPress={handlePickImage}
              className="w-full h-40 border border-dashed border-slate-800 rounded-xl bg-slate-900/40 justify-center items-center overflow-hidden"
            >
              {idPhoto ? (
                <Image
                  source={{ uri: idPhoto }}
                  className="w-full h-full"
                  resizeMode="cover"
                />
              ) : (
                <Text className="text-xs text-slate-400">
                  Tap to Upload Front of ID
                </Text>
              )}
            </Pressable>
          </View>
        ) : (
          <View className="space-y-4">
            <Text className="text-base font-bold text-slate-100">
              Securing Deposit
            </Text>
            <View className="bg-emerald-900 p-4 rounded-xl border border-slate-800">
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
      <View className="p-6 border-t border-black bg-black">
        {currentStep === 1 ? (
          <Pressable
            onPress={handleProceedToPayment}
            className="w-full bg-emerald-600 py-3.5 rounded-xl items-center"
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
