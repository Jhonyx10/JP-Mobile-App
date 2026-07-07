import { useState } from "react";
import {
  Modal,
  View,
  Text,
  Pressable,
  StyleSheet,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

type RatingModalProps = {
  visible: boolean;
  loading?: boolean;
  onSubmit: (payload: { rating: number; comment: string }) => void;
  onClose: () => void;
};

const STAR_COUNT = 5;

export default function RatingModal({
  visible,
  loading = false,
  onSubmit,
  onClose,
}: RatingModalProps) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");

  const handleClose = () => {
    if (loading) return;
    setRating(0);
    setComment("");
    onClose();
  };

  const handleSubmit = () => {
    if (rating < 1 || loading) return;
    onSubmit({ rating, comment: comment.trim() });
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.flex}
      >
        <Pressable style={styles.backdrop} onPress={handleClose}>
          <Pressable style={styles.card} onPress={(event) => event.stopPropagation()}>
            <View style={styles.iconWrap}>
              <Ionicons name="star" size={30} color="#fbbf24" />
            </View>

            <Text style={styles.title}>Rate your repair</Text>
            <Text style={styles.message}>
              How was your experience with this completed repair job?
            </Text>

            <View style={styles.starsRow}>
              {Array.from({ length: STAR_COUNT }, (_, index) => {
                const value = index + 1;
                const active = value <= rating;

                return (
                  <Pressable
                    key={value}
                    onPress={() => setRating(value)}
                    disabled={loading}
                    hitSlop={8}
                    style={styles.starButton}
                  >
                    <Ionicons
                      name={active ? "star" : "star-outline"}
                      size={34}
                      color={active ? "#fbbf24" : "#475569"}
                    />
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.ratingLabel}>
              {rating > 0 ? `${rating} out of ${STAR_COUNT}` : "Tap a star to rate"}
            </Text>

            <TextInput
              value={comment}
              onChangeText={setComment}
              placeholder="Share optional feedback..."
              placeholderTextColor="#64748b"
              multiline
              maxLength={1000}
              editable={!loading}
              style={styles.commentInput}
              textAlignVertical="top"
            />

            <View style={styles.actions}>
              <Pressable
                onPress={handleClose}
                disabled={loading}
                style={[styles.button, styles.cancelButton]}
              >
                <Text style={styles.cancelText}>Not now</Text>
              </Pressable>
              <Pressable
                onPress={handleSubmit}
                disabled={loading || rating < 1}
                style={[
                  styles.button,
                  styles.submitButton,
                  (loading || rating < 1) && styles.disabled,
                ]}
              >
                {loading ? (
                  <ActivityIndicator color="#020617" size="small" />
                ) : (
                  <Text style={styles.submitText}>Submit rating</Text>
                )}
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(2, 6, 23, 0.75)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  card: {
    width: "100%",
    maxWidth: 360,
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
    backgroundColor: "rgba(251, 191, 36, 0.12)",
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
    marginBottom: 18,
  },
  starsRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 8,
  },
  starButton: {
    padding: 2,
  },
  ratingLabel: {
    color: "#cbd5e1",
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 16,
  },
  commentInput: {
    width: "100%",
    minHeight: 96,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    backgroundColor: "#020617",
    color: "#e2e8f0",
    fontSize: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 18,
  },
  actions: {
    flexDirection: "row",
    gap: 10,
    width: "100%",
  },
  button: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
  },
  cancelButton: {
    backgroundColor: "#1e293b",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  submitButton: {
    backgroundColor: "#fbbf24",
  },
  disabled: {
    opacity: 0.6,
  },
  cancelText: {
    color: "#e2e8f0",
    fontSize: 15,
    fontWeight: "600",
  },
  submitText: {
    color: "#020617",
    fontSize: 15,
    fontWeight: "700",
  },
});
