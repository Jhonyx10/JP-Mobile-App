import { Text, View } from "react-native";
import { useAuth } from "@/context/AuthContext";

export default function WorkerProfileScreen() {
  const { user } = useAuth();

  return (
    <View className="flex-1 bg-black px-6 pt-14">
      <Text className="text-sky-400 text-[11px] font-semibold tracking-[2px] uppercase mb-1">
        Account
      </Text>
      <Text className="text-white text-2xl font-bold tracking-tight">Profile</Text>

      <View className="mt-8 bg-neutral-900/60 rounded-2xl border border-white/5 p-5">
        <Text className="text-white text-lg font-semibold">{user?.name ?? "Worker"}</Text>
        <Text className="text-neutral-500 text-sm mt-1">{user?.email}</Text>
        <View className="self-start mt-3 px-2.5 py-1 rounded-full bg-sky-500/10 border border-sky-500/20">
          <Text className="text-sky-400 text-[10px] font-semibold uppercase tracking-wide">
            {user?.role ?? "worker"}
          </Text>
        </View>
      </View>
    </View>
  );
}
