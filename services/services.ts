import { api } from "@/services/api";

interface WorkerType {
  id: number;
  name: string;
  created_at: string;
  updated_at: string;
}

interface Service {
    id: number;
    name: string;
    base_price: string;
    worker_type: number;
    created_at: string;
    updated_at: string;
    required_worker_type: WorkerType;
}

export const getServices = async (params: Record<string, any> = {}): Promise<Service[]> => {
  const response = await api.get<Service[]>(
    "/services", 
    {
    params: params,
  });
  
  return response.data || [];
};

