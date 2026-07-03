import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { File, Paths } from "expo-file-system";
import { useState } from "react";
import { Image, Text, TouchableOpacity, View } from "react-native";

const VehicleImagePicker = ({
  onImageSelected,
}: {
  onImageSelected: (uri: string) => void;
}) => {
  const [image, setImage] = useState<string | null>(null);

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      alert("Sorry, we need camera roll permissions!");
      return;
    }

    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.5,
    });

    if (!result.canceled) {
      const originalUri = result.assets[0].uri;
      const filename =
        originalUri.split("/").pop() || `vehicle_${Date.now()}.jpg`;

      try {
        // 1. Create reference to the temp file
        const sourceFile = new File(originalUri);

        // 2. Create reference to permanent destination in Documents folder
        const destinationFile = new File(Paths.document, filename);

        // 3. Copy using modern API
        await sourceFile.copy(destinationFile);

        // 4. Update UI and notify parent
        const permanentUri = destinationFile.uri;
        setImage(permanentUri);
        onImageSelected(permanentUri);
      } catch (error) {
        console.error("Error saving image:", error);
        // Fallback
        setImage(originalUri);
        onImageSelected(originalUri);
      }
    }
  };

  return (
    <TouchableOpacity
      onPress={pickImage}
      className="items-center justify-center mb-8"
    >
      <View className="w-full h-40 rounded-xl bg-neutral-800 border-2 border-dashed border-neutral-700 items-center justify-center overflow-hidden">
        {image ? (
          <Image
            key={image} // Crucial for re-rendering
            source={{ uri: image }}
            className="w-full h-full"
            resizeMode="cover"
          />
        ) : (
          <View className="items-center">
            <Ionicons name="camera" size={40} color="#555" />
            <Text className="text-gray-500 text-sm mt-2 font-medium">
              Upload Vehicle Photo
            </Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
};

export default VehicleImagePicker;
