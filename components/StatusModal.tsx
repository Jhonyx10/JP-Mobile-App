import React from "react";
import {
  Modal,
  View,
  Text,
  Pressable,
  StyleSheet,
  Platform,
} from "react-native";
import { SymbolView } from "expo-symbols";

type StatusModalVariant = "success" | "cancel" | "info";

interface StatusModalProps {
  visible: boolean;
  variant: StatusModalVariant;
  title: string;
  message: string;
  buttonLabel: string;
  onDismiss: () => void;
  onBackdropPress?: () => void;
}

const variantStyles: Record<
  StatusModalVariant,
  {
    iconColor: string;
    iconBg: string;
    buttonBg: string;
    buttonText: string;
    symbolName: string;
    fallbackGlyph: string;
  }
> = {
  success: {
    iconColor: "#34d399",
    iconBg: "rgba(52, 211, 153, 0.12)",
    buttonBg: "#10b981",
    buttonText: "#020617",
    symbolName: "checkmark.circle.fill",
    fallbackGlyph: "✓",
  },
  cancel: {
    iconColor: "#f87171",
    iconBg: "rgba(248, 113, 113, 0.12)",
    buttonBg: "#1e293b",
    buttonText: "#e2e8f0",
    symbolName: "xmark.circle.fill",
    fallbackGlyph: "✕",
  },
  info: {
    iconColor: "#818cf8",
    iconBg: "rgba(129, 140, 248, 0.12)",
    buttonBg: "#6366f1",
    buttonText: "#f8fafc",
    symbolName: "person.crop.circle.badge.checkmark",
    fallbackGlyph: "🔧",
  },
};

export default function StatusModal({
  visible,
  variant,
  title,
  message,
  buttonLabel,
  onDismiss,
  onBackdropPress,
}: StatusModalProps) {
  const styles2 = variantStyles[variant];
  const handleBackdropPress = onBackdropPress ?? onDismiss;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleBackdropPress}
    >
      <Pressable style={styles.backdrop} onPress={handleBackdropPress}>
        <Pressable style={styles.card} onPress={(event) => event.stopPropagation()}>
          <View style={[styles.iconWrap, { backgroundColor: styles2.iconBg }]}>
            {Platform.OS === "ios" ? (
              <SymbolView
                name={styles2.symbolName as any}
                type="hierarchical"
                tintColor={styles2.iconColor}
                style={{ width: 34, height: 34 }}
              />
            ) : (
              <Text
                style={{
                  fontSize: 30,
                  color: styles2.iconColor,
                  fontWeight: "700",
                }}
              >
                {styles2.fallbackGlyph}
              </Text>
            )}
          </View>

          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>

          <Pressable
            onPress={onDismiss}
            style={[styles.button, { backgroundColor: styles2.buttonBg }]}
          >
            <Text style={[styles.buttonText, { color: styles2.buttonText }]}>
              {buttonLabel}
            </Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(2, 6, 23, 0.75)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  card: {
    width: "100%",
    maxWidth: 340,
    backgroundColor: "#0f172a",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    padding: 24,
    alignItems: "center",
  },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  title: {
    color: "#f8fafc",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 6,
    textAlign: "center",
  },
  message: {
    color: "#94a3b8",
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 20,
  },
  button: {
    width: "100%",
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
  },
  buttonText: {
    fontSize: 15,
    fontWeight: "700",
  },
});
