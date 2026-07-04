import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import ModernTabBar, { modernTabScreenOptions } from "@/components/navigation/ModernTabBar";

export default function WorkerTabLayout() {
  return (
    <Tabs
      tabBar={(props) => <ModernTabBar {...props} accentColor="#38bdf8" />}
      screenOptions={modernTabScreenOptions}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "My Jobs",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "briefcase" : "briefcase-outline"}
              size={22}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "person" : "person-outline"}
              size={22}
              color={color}
            />
          ),
        }}
      />
    </Tabs>
  );
}
