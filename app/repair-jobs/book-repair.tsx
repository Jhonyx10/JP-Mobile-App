import {
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { useForm, Controller } from "react-hook-form";
import VehicleImagePicker from "../../components/VehicleImagePicker";
import { useState } from "react";
import { saveRepairRegistration } from "@/services/repairRegistration";
import { StoredRepairRegistrationData } from "@/types/registrationData";
import { useRouter, useLocalSearchParams } from "expo-router";
import { RepairStepIndicator } from "@/components/RepairStepIndicator";
import DetailBackButton from "@/components/navigation/DetailBackButton";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const BODY_TYPES = ['sedan', 'suv', 'truck', 'van', 'coupe', 'hatchback', 'pickup', 'mpv'];
const ENGINE_TYPES = ['gasoline', 'diesel', 'hybrid', 'electric'];
const TRANSMISSIONS = ['automatic', 'manual', 'cvt'];

export default function BookVehicleRepair() {
  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const { bookingFor: bookingForParam } = useLocalSearchParams<{ bookingFor?: string }>();
  const bookingFor = bookingForParam === "other" ? "other" : "self";

  const [imageUri, setImageUri] = useState<string | null>(null);

  const handleImageSelected = (uri: string) => {
    setImageUri(uri);
    setValue("image", uri); // Manually set the value in react-hook-form
  };

  const FieldLabel = ({ title }: { title: string }) => (
    <Text className="text-neutral-500 text-xs font-medium mb-1.5 ml-1">
      {title}
    </Text>
  );

  const FieldError = ({ message }: { message?: string }) =>
    message ? (
      <Text className="text-red-400 text-xs mt-1.5 ml-1">{message}</Text>
    ) : null;

  const SectionHeader = ({ title }: { title: string }) => (
    <Text className="text-emerald-400 font-semibold text-[11px] uppercase tracking-[2px] mt-8 mb-3">
      {title}
    </Text>
  );

  const onSubmit = async (formData: any) => {
    // Construct the object matching your interface
    const dataToStore: StoredRepairRegistrationData = {
      ...formData,
      brand: formData.brand || "",
      model: formData.model || "",
      body_type: formData.body_type || "",
      engine_type: formData.engine_type || "",
      transmission: formData.transmission || "",
      chassis_number: formData.chassis_number || "",
      plate_number: formData.plate_number || "",
      image: imageUri || "",
      image_url: imageUri || "",
      status: "for_repair",
      service_ids: null,
      booking_for: bookingFor,
      customer_name: bookingFor === "other" ? formData.first_name + " " + formData.last_name || "" : "",
      phone_number: bookingFor === "other" ? formData.phone_number || "" : "",
      email: bookingFor === "other" ? formData.email || "" : "",
    };

    // Save to secure storage
    await saveRepairRegistration(dataToStore);

    console.log("Data stored successfully!");

    router.push("/repair-jobs/repair-services");
  };

  return (
    <ScrollView
      className="flex-1 bg-black"
      contentContainerStyle={{ padding: 20, paddingTop: insets.top + 8, paddingBottom: 32 }}
    >
      <DetailBackButton variant="inline" />
      <RepairStepIndicator currentStep={1} />

      <Text className="text-emerald-400 text-[11px] font-semibold tracking-[2px] uppercase mb-1">
        Step 1 of 3
      </Text>
            {/* Customer Information — only when booking for someone else */}
      {bookingFor === "other" && (
        <>
          <SectionHeader title="Customer Information" />
          <View className="bg-neutral-900/60 p-4 rounded-2xl border border-white/5 gap-y-4">
            <View>
              <FieldLabel title="First Name" />
              <Controller
                control={control}
                name="first_name"
                rules={{ required: "First name is required" }}
                render={({ field: { onChange, value } }) => (
                  <TextInput
                    placeholder="First name"
                    placeholderTextColor="#525252"
                    className={`text-white border-b pb-3 ${
                      errors.first_name ? "border-red-500" : "border-white/10"
                    }`}
                    onChangeText={onChange}
                    value={value}
                  />
                )}
              />
              <FieldError message={errors.first_name?.message as string} />
            </View>
            <View>
              <FieldLabel title="Last Name" />
              <Controller
                control={control}
                name="last_name"
                rules={{ required: "Customer Last Name is required" }}
                render={({ field: { onChange, value } }) => (
                  <TextInput
                    placeholder="Last name"
                    placeholderTextColor="#525252"
                    className={`text-white border-b pb-3 ${
                      errors.last_name ? "border-red-500" : "border-white/10"
                    }`}
                    onChangeText={onChange}
                    value={value}
                  />
                )}
              />
              <FieldError message={errors.last_name?.message as string} />
            </View>

            <View>
              <FieldLabel title="Customer phone number (optional)" />
              <Controller
                control={control}
                name="phone_number"
                render={({ field: { onChange, value } }) => (
                  <TextInput
                    placeholder="09XX-XXX-XXXX"
                    placeholderTextColor="#525252"
                    keyboardType="phone-pad"
                    className={`text-white border-b pb-3 ${
                      errors.phone_number ? "border-red-500" : "border-white/10"
                    }`}
                    onChangeText={onChange}
                    value={value}
                  />
                )}
              />
              <FieldError message={errors.phone_number?.message as string} />
            </View>

            <View>
              <FieldLabel title="Customer email (optional)" />
              <Controller
                control={control}
                name="email"
                render={({ field: { onChange, value } }) => (
                  <TextInput
                    placeholder="name@example.com"
                    placeholderTextColor="#525252"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    className="text-white"
                    onChangeText={onChange}
                    value={value}
                  />
                )}
              />
            </View>
          </View>
        </>
      )}
       <SectionHeader title="Vehicle details" />
      <Text className="text-neutral-500 mb-2">
        Tell us about the vehicle that needs work.
      </Text>

      <VehicleImagePicker onImageSelected={handleImageSelected} />

      {/* Basic Info */}
      <SectionHeader title="Identification" />
      <View className="flex-row gap-3">
        <View className="flex-1">
          <FieldLabel title="Brand" />
          <Controller
            control={control}
            name="brand"
            rules={{ required: "Brand is required" }}
            render={({ field: { onChange, value } }) => (
              <TextInput
                placeholder="e.g. Toyota"
                placeholderTextColor="#525252"
                className={`bg-neutral-900/60 text-white p-4 rounded-xl border ${errors.brand ? "border-red-500" : "border-white/5"
                  }`}
                onChangeText={onChange}
                value={value}
              />
            )}
          />
          <FieldError message={errors.brand?.message as string} />
        </View>
        <View className="flex-1">
          <FieldLabel title="Model" />
          <Controller
            control={control}
            name="model"
            rules={{ required: "Model is required" }}
            render={({ field: { onChange, value } }) => (
              <TextInput
                placeholder="e.g. Camry"
                placeholderTextColor="#525252"
                className={`bg-neutral-900/60 text-white p-4 rounded-xl border ${errors.model ? "border-red-500" : "border-white/5"
                  }`}
                onChangeText={onChange}
                value={value}
              />
            )}
          />
          <FieldError message={errors.model?.message as string} />
        </View>
      </View>

      {/* Specifications */}
      <SectionHeader title="Specifications" />
      <View className="gap-y-5">

        {/* Body Type */}
        <View>
          <FieldLabel title="Body type" />
          <Controller
            control={control}
            name="body_type"
            rules={{ required: "Body type is required" }}
            render={({ field: { onChange, value } }) => (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row">
                {BODY_TYPES.map((type) => (
                  <TouchableOpacity
                    key={type}
                    onPress={() => onChange(type)}
                    className={`mr-2 px-4 py-2.5 flex-row items-center justify-center rounded-xl border transition-colors ${value === type ? "bg-emerald-500/20 border-emerald-500/50" : "bg-neutral-900/60 border-white/5"
                      }`}
                  >
                    <Text className={`capitalize font-medium text-sm ${value === type ? "text-emerald-400" : "text-neutral-400"}`}>
                      {type}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          />
          <FieldError message={errors.body_type?.message as string} />
        </View>

        {/* Engine Type */}
        <View>
          <FieldLabel title="Engine type" />
          <Controller
            control={control}
            name="engine_type"
            rules={{ required: "Engine type is required" }}
            render={({ field: { onChange, value } }) => (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row">
                {ENGINE_TYPES.map((type) => (
                  <TouchableOpacity
                    key={type}
                    onPress={() => onChange(type)}
                    className={`mr-2 px-4 py-2.5 flex-row items-center justify-center rounded-xl border transition-colors ${value === type ? "bg-emerald-500/20 border-emerald-500/50" : "bg-neutral-900/60 border-white/5"
                      }`}
                  >
                    <Text className={`capitalize font-medium text-sm ${value === type ? "text-emerald-400" : "text-neutral-400"}`}>
                      {type}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          />
          <FieldError message={errors.engine_type?.message as string} />
        </View>

        {/* Transmission */}
        <View>
          <FieldLabel title="Transmission" />
          <Controller
            control={control}
            name="transmission"
            rules={{ required: "Transmission is required" }}
            render={({ field: { onChange, value } }) => (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row">
                {TRANSMISSIONS.map((type) => (
                  <TouchableOpacity
                    key={type}
                    onPress={() => onChange(type)}
                    className={`mr-2 px-4 py-2.5 flex-row items-center justify-center rounded-xl border transition-colors ${value === type ? "bg-emerald-500/20 border-emerald-500/50" : "bg-neutral-900/60 border-white/5"
                      }`}
                  >
                    <Text className={`capitalize font-medium text-sm ${value === type ? "text-emerald-400" : "text-neutral-400"}`}>
                      {type}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          />
          <FieldError message={errors.transmission?.message as string} />
        </View>
      </View>

      {/* Registration Section */}
      <SectionHeader title="Registration" />
      <View className="bg-neutral-900/60 p-4 rounded-2xl border border-white/5 gap-y-4">
        <View>
          <FieldLabel title="Chassis number" />
          <Controller
            control={control}
            name="chassis_number"
            rules={{ required: "Chassis number is required" }}
            render={({ field: { onChange, value } }) => (
              <TextInput
                placeholder="CHASSIS-000000"
                placeholderTextColor="#525252"
                className={`text-white border-b pb-3 ${errors.chassis_number ? "border-red-500" : "border-white/10"
                  }`}
                onChangeText={onChange}
                value={value}
              />
            )}
          />
          <FieldError message={errors.chassis_number?.message as string} />
        </View>
        <View>
          <FieldLabel title="Plate number" />
          <Controller
            control={control}
            name="plate_number"
            rules={{ required: "Plate number is required" }}
            render={({ field: { onChange, value } }) => (
              <TextInput
                placeholder="PLATE-000000"
                placeholderTextColor="#525252"
                className="text-white"
                onChangeText={onChange}
                value={value}
              />
            )}
          />
          <FieldError message={errors.plate_number?.message as string} />
        </View>
      </View>
      <TouchableOpacity
        className="bg-emerald-400 p-5 rounded-2xl items-center mt-10"
        onPress={handleSubmit(onSubmit)}
      >
        <Text className="text-black font-bold text-base">
          Continue to services
        </Text>
      </TouchableOpacity>

      <View className="h-20" />
    </ScrollView>
  );
}