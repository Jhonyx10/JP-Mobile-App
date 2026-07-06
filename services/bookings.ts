import { api } from "./api";
import { tokenStorage } from "./tokenStorage";
import type { Booking } from "@/types/booking";

export const getCustomerBookings = async (): Promise<Booking[]> => {
  const user = await tokenStorage.getUser();

  if (!user?.id) {
    throw new Error("No authenticated user found");
  }

  const { data } = await api.get<Booking[]>(`/bookings/customer/${user.id}`);
  return data ?? [];
};

export const getBookingById = async (id: number | string): Promise<Booking> => {
  const { data } = await api.get<Booking>(`/bookings/${id}`);
  return data;
};
