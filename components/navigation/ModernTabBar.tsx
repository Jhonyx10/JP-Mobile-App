import type { ComponentProps } from "react";
import { View, Pressable, Text, Platform, StyleSheet } from "react-native";
import { Tabs } from "expo-router";
import { BlurView } from "expo-blur";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type TabBarRenderProps = Parameters<
  NonNullable<ComponentProps<typeof Tabs>["tabBar"]>
>[0];

type ModernTabBarProps = TabBarRenderProps & {
  accentColor?: string;
};

const INACTIVE_COLOR = "#cbd5e1";

function TabBarBackground() {
  if (Platform.OS === "ios") {
    return (
      <>
        <BlurView
          intensity={45}
          tint="systemChromeMaterialDark"
          style={StyleSheet.absoluteFill}
        />
        <View style={[StyleSheet.absoluteFill, styles.iosGlassOverlay]} />
      </>
    );
  }

  return <View style={[StyleSheet.absoluteFill, styles.androidGlass]} />;
}

export default function ModernTabBar({
  state,
  descriptors,
  navigation,
  accentColor = "#10b981",
}: ModernTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.wrapper,
        { paddingBottom: Math.max(insets.bottom, 10) },
      ]}
      pointerEvents="box-none"
    >
      <View style={styles.bar}>
        <View style={styles.barBackground} pointerEvents="none">
          <TabBarBackground />
          <View style={styles.barBorder} />
        </View>

        <View style={styles.barContent}>
          {state.routes.map((route, index) => {
            const { options } = descriptors[route.key];
            const isFocused = state.index === index;
            const label = options.title ?? route.name;
            const color = isFocused ? accentColor : INACTIVE_COLOR;

            const onPress = () => {
              const event = navigation.emit({
                type: "tabPress",
                target: route.key,
                canPreventDefault: true,
              });

              if (!isFocused && !event.defaultPrevented) {
                navigation.navigate(route.name, route.params);
              }
            };

            const onLongPress = () => {
              navigation.emit({
                type: "tabLongPress",
                target: route.key,
              });
            };

            return (
              <Pressable
                key={route.key}
                accessibilityRole="button"
                accessibilityState={isFocused ? { selected: true } : {}}
                accessibilityLabel={options.tabBarAccessibilityLabel}
                onPress={onPress}
                onLongPress={onLongPress}
                style={styles.tab}
              >
                <View
                  style={[
                    styles.tabInner,
                    isFocused && {
                      backgroundColor: `${accentColor}28`,
                      borderColor: `${accentColor}55`,
                    },
                  ]}
                >
                  {options.tabBarIcon?.({
                    focused: isFocused,
                    color,
                    size: 22,
                  })}
                  <Text
                    style={[
                      styles.label,
                      { color },
                      isFocused && styles.labelActive,
                    ]}
                    numberOfLines={1}
                  >
                    {label}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 16,
    paddingTop: 8,
    backgroundColor: "transparent",
  },
  bar: {
    position: "relative",
    borderRadius: 22,
    overflow: "hidden",
    minHeight: 64,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.35,
        shadowRadius: 20,
      },
      android: {
        elevation: 12,
      },
    }),
  },
  barBackground: {
    ...StyleSheet.absoluteFill,
    zIndex: 0,
  },
  iosGlassOverlay: {
    backgroundColor: "rgba(255, 255, 255, 0.06)",
  },
  androidGlass: {
    backgroundColor: "rgba(30, 41, 59, 0.82)",
  },
  barBorder: {
    ...StyleSheet.absoluteFill,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.18)",
  },
  barContent: {
    zIndex: 10,
    elevation: 10,
    flexDirection: "row",
    alignItems: "center",
    padding: 6,
  },
  tab: {
    flex: 1,
  },
  tabInner: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "transparent",
    gap: 4,
  },
  label: {
    fontSize: 10,
    fontWeight: "600",
    letterSpacing: 0.2,
  },
  labelActive: {
    fontWeight: "700",
  },
});

export const modernTabScreenOptions = {
  headerShown: false,
  tabBarShowLabel: false,
  tabBarActiveTintColor: "#ffffff",
  tabBarInactiveTintColor: INACTIVE_COLOR,
  tabBarStyle: {
    position: "absolute" as const,
    backgroundColor: "transparent",
    borderTopWidth: 0,
    elevation: 0,
    shadowOpacity: 0,
  },
  tabBarBackground: () => null,
};
