import EchoImport from "laravel-echo";
import PusherImport from "pusher-js/react-native";
import axios from "axios";
import { tokenStorage } from "./tokenStorage";

const PUSHER_KEY = process.env.EXPO_PUBLIC_PUSHER_APP_KEY;
const PUSHER_CLUSTER = process.env.EXPO_PUBLIC_PUSHER_APP_CLUSTER;
const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/api\/?$/, "");

// Metro/CJS interop — default imports may be the module namespace object, not the class.
const Echo =
  (EchoImport as { default?: typeof EchoImport }).default ?? EchoImport;

const Pusher =
  (PusherImport as { Pusher?: typeof PusherImport }).Pusher ??
  (PusherImport as { default?: typeof PusherImport }).default ??
  PusherImport;

type EchoInstance = InstanceType<typeof Echo>;

let echoInstance: EchoInstance | null = null;

function createPusherClient(token: string | null) {
  if (!PUSHER_KEY || !PUSHER_CLUSTER) {
    throw new Error("Missing Pusher credentials");
  }

  if (typeof Pusher !== "function") {
    throw new TypeError("Pusher client failed to load — check pusher-js/react-native import");
  }

  return new Pusher(PUSHER_KEY, {
    cluster: PUSHER_CLUSTER,
    forceTLS: true,
    authorizer: (channel) => ({
      authorize: (socketId, callback) => {
        axios
          .post(
            `${API_BASE_URL}/broadcasting/auth`,
            {
              socket_id: socketId,
              channel_name: channel.name,
            },
            {
              headers: {
                Accept: "application/json",
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
              },
            }
          )
          .then((response) => callback(null, response.data))
          .catch((error) => {
            console.warn("Pusher auth failed:", error?.response?.data ?? error.message);
            callback(error, null);
          });
      },
    }),
  });
}

export async function getEcho(): Promise<EchoInstance | null> {
  if (!PUSHER_KEY || !PUSHER_CLUSTER || !API_BASE_URL) {
    console.warn("Pusher credentials missing — real-time updates disabled.");
    return null;
  }

  if (echoInstance) {
    return echoInstance;
  }

  if (typeof Echo !== "function") {
    throw new TypeError("Laravel Echo failed to load — check laravel-echo import");
  }

  const token = await tokenStorage.getToken();
  const pusherClient = createPusherClient(token);

  if (__DEV__) {
    Pusher.logToConsole = true;
  }

  echoInstance = new Echo({
    broadcaster: "pusher",
    key: PUSHER_KEY,
    cluster: PUSHER_CLUSTER,
    forceTLS: true,
    client: pusherClient,
  });

  return echoInstance;
}

export function disconnectEcho(): void {
  echoInstance?.disconnect();
  echoInstance = null;
}
