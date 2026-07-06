import React, { useRef, useState } from "react";
import { View, ActivityIndicator, StyleSheet } from "react-native";
import { WebView } from "react-native-webview";
import { useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import StatusModal from "@/components/StatusModal";
import { confirmCheckout } from "@/services/paymongoApi";
import DetailBackButton from "@/components/navigation/DetailBackButton";

type ModalState = { visible: boolean; variant: "success" | "cancel" | "error" };
type CheckoutContext = "reservation" | "repair";

function isPaymentSuccessUrl(url: string): boolean {
  return (
    url.includes("/payment/success") ||
    url.includes("payment/success") ||
    url.includes("status=success")
  );
}

function isPaymentCancelUrl(url: string): boolean {
  return (
    url.includes("/payment/cancel") ||
    url.includes("payment/cancel") ||
    url.includes("status=cancel")
  );
}

export default function PayMongoCheckout() {
  const { url, checkoutSessionId, context, repairJobId } =
    useLocalSearchParams<{
      url: string;
      checkoutSessionId: string;
      context?: CheckoutContext;
      repairJobId?: string;
    }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const hasConfirmed = useRef(false);
  const isRepairFlow = context === "repair";

  const [modal, setModal] = useState<ModalState>({
    visible: false,
    variant: "success",
  });

  const invalidateRelatedQueries = () => {
    queryClient.invalidateQueries({ queryKey: ["vehicles"] });
    queryClient.invalidateQueries({ queryKey: ["my-bookings"] });

    if (isRepairFlow && repairJobId) {
      queryClient.invalidateQueries({
        queryKey: ["repairJob", Number(repairJobId)],
      });
      queryClient.invalidateQueries({ queryKey: ["repairs"] });
    }
  };

  const handlePaymentSuccess = async () => {
    if (hasConfirmed.current) return;
    hasConfirmed.current = true;

    if (!checkoutSessionId) {
      console.error("Missing checkout_session_id — cannot confirm payment.");
      setModal({ visible: true, variant: "error" });
      return;
    }

    const maxAttempts = 5;
    const delayMs = 2000;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const result = await confirmCheckout(checkoutSessionId);
        console.log("Payment confirmed:", result);
        invalidateRelatedQueries();
        setModal({ visible: true, variant: "success" });
        return;
      } catch (error: unknown) {
        const status = (error as { response?: { status?: number } })?.response
          ?.status;

        if (status === 422 && attempt < maxAttempts) {
          await new Promise((resolve) => setTimeout(resolve, delayMs));
          continue;
        }

        console.error("Failed to confirm payment:", error);
        hasConfirmed.current = false;
        setModal({ visible: true, variant: "error" });
        return;
      }
    }
  };

  const handleNavigationStateChange = (navState: { url: string }) => {
    if (isPaymentSuccessUrl(navState.url)) {
      handlePaymentSuccess();
    }
    if (isPaymentCancelUrl(navState.url)) {
      setModal({ visible: true, variant: "cancel" });
    }
  };

  const handleDismiss = () => {
    setModal((prev) => ({ ...prev, visible: false }));

    if (modal.variant === "success") {
      invalidateRelatedQueries();

      if (isRepairFlow && repairJobId) {
        router.replace(`/repair-jobs/${repairJobId}`);
        return;
      }

      router.dismissAll();
      router.replace("/(customer)");
      return;
    }

    router.back();
  };

  return (
    <View style={styles.container}>
      <DetailBackButton
        variant="bar"
        title={isRepairFlow ? "Repair payment" : "Reservation payment"}
        subtitle="Secure checkout"
        accentColor="#34d399"
      />
      <WebView
        source={{ uri: url }}
        onNavigationStateChange={handleNavigationStateChange}
        startInLoadingState={true}
        renderLoading={() => (
          <ActivityIndicator
            size="large"
            color="#10b981"
            style={styles.loader}
          />
        )}
      />

      <StatusModal
        visible={modal.visible}
        variant={modal.variant === "error" ? "cancel" : modal.variant}
        title={
          modal.variant === "success"
            ? isRepairFlow
              ? "Down payment received"
              : "Reservation secured"
            : modal.variant === "error"
              ? "Confirmation failed"
              : "Payment cancelled"
        }
        message={
          modal.variant === "success"
            ? isRepairFlow
              ? "Your 30% down payment was received. Your repair job is now confirmed."
              : "Your reservation is confirmed. The vehicle status is now updated to HOLD."
            : modal.variant === "error"
              ? "Payment may have succeeded but we could not update your records. Please contact support."
              : "Payment gateway authentication was cancelled."
        }
        buttonLabel={
          modal.variant === "success"
            ? isRepairFlow
              ? "Back to repair job"
              : "Back to home"
            : "Go back"
        }
        onDismiss={handleDismiss}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#020617" },
  loader: {
    position: "absolute",
    top: "50%",
    left: "50%",
    transform: [{ translateX: -25 }, { translateY: -25 }],
  },
});
