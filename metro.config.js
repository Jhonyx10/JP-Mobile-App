const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

// Laravel Echo's ESM build breaks Metro's constructor resolution — use CommonJS build.
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === "laravel-echo") {
    return {
      filePath: path.resolve(
        __dirname,
        "node_modules/laravel-echo/dist/echo.common.js"
      ),
      type: "sourceFile",
    };
  }

  if (moduleName === "pusher-js/react-native") {
    return {
      filePath: path.resolve(
        __dirname,
        "node_modules/pusher-js/dist/react-native/pusher.js"
      ),
      type: "sourceFile",
    };
  }

  return context.resolveRequest(context, moduleName, platform);
};

module.exports = withNativeWind(config, { input: "./global.css" });
