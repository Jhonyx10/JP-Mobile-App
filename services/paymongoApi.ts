import { api } from "./api";

interface CheckoutPayload {
  vehicle_id: string | string[];
  government_id: string;
}

export interface CheckoutResponse {
  success?: boolean;
  checkout_url?: string;
  checkout_session_id?: string;
  invoice_number?: string;
  booking_id?: number;
}

export interface RepairCheckoutResponse {
  success?: boolean;
  checkout_url?: string;
  checkout_session_id?: string;
  invoice_number?: string;
  repair_job_id?: number;
  down_payment_amount?: number;
  total_amount?: number;
}

export interface RepairFinalCheckoutResponse {
  success?: boolean;
  checkout_url?: string;
  checkout_session_id?: string;
  invoice_number?: string;
  repair_job_id?: number;
  amount_paid?: number;
  total_amount?: number;
}

export interface ConfirmCheckoutResponse {
  success: boolean;
  payment_status?: string;
  payment_type?: string;
  invoice_number?: string;
  invoice_status?: string;
  amount_due?: number;
  booking_status?: string;
  repair_job_status?: string;
  vehicle_status?: string;
}

export const createPaymongoCheckout = async (payload: CheckoutPayload | FormData) => {
  const isFormData = payload instanceof FormData;
  const config = isFormData ? {
    headers: {},
    transformRequest: (data: any) => data,
  } : {};

  const response = await api.post<CheckoutResponse>(
    "/paymongo/checkout",
    payload,
    config
  );
  return response.data;
};

export const createRepairDownPaymentCheckout = async (repairJobId: number) => {
  const response = await api.post<RepairCheckoutResponse>(
    "/paymongo/repair-checkout",
    { repair_job_id: repairJobId }
  );
  return response.data;
};

export const createRepairFinalPaymentCheckout = async (repairJobId: number) => {
  const response = await api.post<RepairFinalCheckoutResponse>(
    "/paymongo/repair-final-checkout",
    { repair_job_id: repairJobId }
  );
  return response.data;
};

export const confirmCheckout = async (checkoutSessionId: string) => {
  const response = await api.post<ConfirmCheckoutResponse>("/paymongo/confirm", {
    checkout_session_id: checkoutSessionId,
  });
  return response.data;
};
