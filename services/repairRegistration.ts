import * as SecureStore from 'expo-secure-store';
import { StoredRepairRegistrationData } from '@/types/registrationData';

const STORAGE_KEY = 'pending_repair_registration';

export const saveRepairRegistration = async (data: any) => {
  try {
    // This will print the object that is failing
    console.log("Attempting to stringify:", data);
    const jsonValue = JSON.stringify(data);
    await SecureStore.setItemAsync(STORAGE_KEY, jsonValue);
  } catch (error) {
    console.error('Error saving repair data:', error);
  }
};

export const getRepairRegistration = async (): Promise<StoredRepairRegistrationData | null> => {
  try {
    const jsonValue = await SecureStore.getItemAsync(STORAGE_KEY);
    return jsonValue != null ? JSON.parse(jsonValue) : null;
  } catch (error) {
    console.error('Error reading repair data:', error);
    return null;
  }
};

export const clearRepairRegistration = async (): Promise<void> => {
  try {
    await SecureStore.deleteItemAsync(STORAGE_KEY);
  } catch (error) {
    console.error('Error clearing repair data:', error);
  }
};

