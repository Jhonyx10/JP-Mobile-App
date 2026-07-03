const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

// 1. Fetch your project's base Metro layout config
const config = getDefaultConfig(__dirname);

// 2. Wrap it with the NativeWind compiler middleware, pointing to your root CSS
module.exports = withNativeWind(config, { input: "./global.css" });
