import { api } from './api'; // Your axios instance
import { tokenStorage } from './tokenStorage';

export const loginUser = async (credentials: { email: string; password: string }) => {
  const { data } = await api.post('/login', credentials);

  // Laravel Sanctum-style response: { access_token, token_type, user }
  if (data.access_token) {
    await tokenStorage.saveToken(data.access_token);
    await tokenStorage.saveUser(data.user);
  }

  return data;
};

export const logoutUser = async () => {
  await tokenStorage.clearToken();
  await tokenStorage.clearUser();
};