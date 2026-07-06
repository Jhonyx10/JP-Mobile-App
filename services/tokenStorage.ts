import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'user_api_token';
const USER_KEY = 'user_details';

// Adjust this to match whatever shape your Laravel /login response
// actually returns for the user object.
export interface WorkerType {
  id: number;
  name: string;
}

export interface StoredUser {
  id: number;
  name: string;
  email: string;
  email_verified_at: string | null;
  role: string;
  created_at: string;
  updated_at: string;
  worker_type_id?: number | null;
  worker_type?: WorkerType | null;
}

export const tokenStorage = {
  // Save the token on login
  saveToken: async (token: string): Promise<void> => {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
  },

  // Get the token for API requests
  getToken: async (): Promise<string | null> => {
    return await SecureStore.getItemAsync(TOKEN_KEY);
  },

  // Remove the token on logout
  clearToken: async (): Promise<void> => {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  },

  // Save the user on login — SecureStore only stores strings,
  // so the object has to be serialized first.
  saveUser: async (user: StoredUser): Promise<void> => {
    await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
  },

  // Get the user for use elsewhere in the app (profile screen, etc.)
  getUser: async (): Promise<StoredUser | null> => {
    const raw = await SecureStore.getItemAsync(USER_KEY);
    return raw ? (JSON.parse(raw) as StoredUser) : null;
  },

  // Remove the user on logout
  clearUser: async (): Promise<void> => {
    await SecureStore.deleteItemAsync(USER_KEY);
  },
};