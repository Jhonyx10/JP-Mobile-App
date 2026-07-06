import type { Vehicle } from "./repair";

export interface Booking {
  id: number;
  customer_id: number;
  vehicle_id: number;
  status: "pending_payment" | "confirmed" | "expired" | "cancelled" | string;
  government_id_path?: string | null;
  reservation_fee: number | string;
  expires_at: string;
  created_at: string;
  updated_at: string;
  vehicle: Vehicle;
}
