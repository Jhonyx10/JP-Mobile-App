import axios from 'axios';
import { tokenStorage } from './tokenStorage'; // ✅ Import your helper

const BASE_URL = process.env.EXPO_PUBLIC_API_URL;

export const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

// 🚀 AUTOMATIC AUTHENTICATION ATTACHMENT
api.interceptors.request.use(
  async (config) => {
    const token = await tokenStorage.getToken();
    
    if (token) {
      // Attach bearer token structure natively accepted by standard backends
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

if (__DEV__) {
  console.log(`🚀 API Client initialized connecting to: ${BASE_URL}`);
}