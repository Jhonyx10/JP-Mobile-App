import React, { useRef } from "react";
import {
  Text,
  View,
  useWindowDimensions,
  Pressable,
  Image,
  StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  interpolate,
  Extrapolation,
  useAnimatedScrollHandler,
  type SharedValue,
} from "react-native-reanimated";

interface SlideItem {
  id: string;
  // Swap these for your final picks — kept as a single constant per slide
  // so they're easy to find and replace later.
  image: string;
  title: string;
  accentWord: string;
  description: string;
  accentText: string;
}

const SLIDES: SlideItem[] = [
  {
    id: "1",
    image:
      "https://images.unsplash.com/photo-1755288348835-dc6c29852299?q=80&w=1600&auto=format&fit=crop",
    title: "Find Your Dream",
    accentWord: "Ride",
    description:
      "Browse thousands of certified new and pre-owned luxury vehicles.",
    accentText: "text-indigo-400",
  },
  {
    id: "2",
    image:
      "https://images.unsplash.com/photo-1658052855902-0e3428bd89fc?q=80&w=1600&auto=format&fit=crop",
    title: "Expert Pit-Stop",
    accentWord: "Service",
    description:
      "Book instant maintenance and track real-time vehicle repairs.",
    accentText: "text-emerald-400",
  },
  {
    id: "3",
    image:
      "https://images.unsplash.com/photo-1758228664396-9010f6657f41?q=80&w=1600&auto=format&fit=crop",
    title: "Seamless",
    accentWord: "Management",
    description: "Track vehicle history logs and manage titles effortlessly.",
    accentText: "text-amber-400",
  },
];

function PaginationDot({
  index,
  scrollX,
  screenWidth,
}: {
  index: number;
  scrollX: SharedValue<number>;
  screenWidth: number;
}) {
  const dotStyle = useAnimatedStyle(() => {
    const inputRange = [
      (index - 1) * screenWidth,
      index * screenWidth,
      (index + 1) * screenWidth,
    ];
    const width = interpolate(
      scrollX.value,
      inputRange,
      [8, 24, 8],
      Extrapolation.CLAMP
    );
    const opacity = interpolate(
      scrollX.value,
      inputRange,
      [0.4, 1, 0.4],
      Extrapolation.CLAMP
    );
    return { width, opacity };
  });

  return (
    <Animated.View
      style={dotStyle}
      className="h-2 rounded-full bg-indigo-500"
    />
  );
}

export default function Onboarding() {
  const { width: SCREEN_WIDTH } = useWindowDimensions();
  const scrollX = useSharedValue(0);
  const flatListRef = useRef<Animated.FlatList<SlideItem>>(null);
  const router = useRouter();

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollX.value = event.contentOffset.x;
    },
  });

  const handleNext = (index: number) => {
    if (index < SLIDES.length - 1) {
      flatListRef.current?.scrollToIndex({ index: index + 1, animated: true });
    } else {
      router.replace("/(auth)/welcome");
    }
  };

  return (
    <View className="flex-1 bg-slate-950">
      <StatusBar barStyle="light-content" backgroundColor="#020617" />

      <Animated.FlatList
        ref={flatListRef}
        data={SLIDES}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        renderItem={({ item, index }) => (
          <View style={{ width: SCREEN_WIDTH }} className="flex-1">
            {/* --- FULL-BLEED PHOTO --- */}
            <Image
              source={{ uri: item.image }}
              className="absolute inset-0 w-full h-full"
              resizeMode="cover"
            />

            {/* Scrim so text/buttons stay legible over any photo */}
            <LinearGradient
              colors={["rgba(2,6,23,0.15)", "rgba(2,6,23,0.55)", "#020617"]}
              locations={[0, 0.55, 1]}
              className="absolute inset-0 w-full h-full"
            />

            {/* Decorative indigo glow to match the rest of the app */}
            <View className="absolute -bottom-16 -left-24 w-80 h-80 rounded-full bg-indigo-500/10 blur-3xl" />

            <SafeAreaView
              className="flex-1 justify-between px-8 py-4"
              edges={["top", "bottom"]}
            >
              {/* --- PROGRESS DOTS --- */}
              <View className="flex-row justify-center gap-2 mt-4">
                {SLIDES.map((_, dotIndex) => (
                  <PaginationDot
                    key={dotIndex}
                    index={dotIndex}
                    scrollX={scrollX}
                    screenWidth={SCREEN_WIDTH}
                  />
                ))}
              </View>

              {/* --- COPY + CTA --- */}
              <View className="mb-8">
                <Text className="text-4xl font-extrabold text-white mb-4 tracking-tight">
                  {item.title}{" "}
                  <Text className={item.accentText}>{item.accentWord}</Text>
                </Text>
                <Text className="text-slate-300 text-[15px] leading-6 mb-10">
                  {item.description}
                </Text>
                <Pressable
                  onPress={() => handleNext(index)}
                  className="h-14 rounded-2xl bg-indigo-600 active:bg-indigo-700 active:scale-[0.99] justify-center items-center shadow-xl shadow-indigo-600/20 dynamic-transition"
                >
                  <Text className="text-white font-bold text-base tracking-wide">
                    {index === SLIDES.length - 1
                      ? "Get Rolling"
                      : "Next Engine"}
                  </Text>
                </Pressable>

                {index < SLIDES.length - 1 && (
                  <Pressable
                    onPress={() => router.replace("/(auth)/welcome")}
                    className="items-center mt-4"
                  >
                    <Text className="text-slate-400 text-sm font-semibold">
                      Skip
                    </Text>
                  </Pressable>
                )}
              </View>
            </SafeAreaView>
          </View>
        )}
      />
    </View>
  );
}
