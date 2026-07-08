import { api } from "./api";

export interface InventoryItem {
  id: number;
  item_name: string;
  sku?: string;
  unit?: string;
  quantity_in_stock: number;
  unit_cost?: number | string;
}

export const getInventories = async (): Promise<InventoryItem[]> => {
  const response = await api.get<{ data: InventoryItem[] }>("/inventories");
  return response.data.data;
};

export interface LogItemsUsedPayload {
  repair_job_id: number;
  repair_job_service_id: number;
  notes?: string | null;
  items: { inventory_id: number; quantity: number }[];
}

// NOTE: adjust this path to match your actual Laravel route for
// workerItemsRepairLog — placeholder based on the controller method name.
export const logRepairItemsUsed = async (payload: LogItemsUsedPayload) => {
  const response = await api.post("/repair-jobs/items", payload);
  return response.data;
};