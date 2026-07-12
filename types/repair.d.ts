export interface Vehicle {
  id: number;
  user_id: number;
  brand: string;
  model: string;
  body_type: string;
  engine_type: string;
  transmission: string;
  chassis_number: string;
  plate_number: string;
  image: string;
  status: string;
  price: string | null;
  created_at: string;
  updated_at: string;
  image_url: string;
  user?: {
    id: number;
    name: string;
    email?: string;
  } | null;
}

interface WorkerType {
  id: number;
  name: string;
  created_at: string;
  updated_at: string;
}

interface ServicePivot {
  repair_job_id: number;
  service_id: number;
  id: number;
  status: string;
  actual_price: string;
  created_at: string;
  updated_at: string;
}

interface Worker {
  id: number;
  name: string;
  // add other worker fields as needed
}

interface Service {
  id: number;
  name: string;
  base_price: string;
  worker_type: number;
  created_at: string;
  updated_at: string;
  pivot: ServicePivot;
  required_worker_type: WorkerType;
  workers: Worker[];
}

interface CustomerInformation {
  first_name?: string | null;
  last_name?: string | null;
  email?: string | null;
  phone_number?: string | null;
}

interface Invoice {
  id: number;
  repair_job_id: number;
  invoice_number: string;
  type: string;
  parent_id: number | null;
  version: number;
  labor_cost: string;
  material_cost: string;
  tax: string;
  total_amount: string;
  amount_due: string;
  status: string;
  authorized_at: string | null;
  rejection_reason: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

interface RepairRating {
  id: number;
  repair_id: number;
  rating: number;
  comment: string | null;
  created_at: string;
  updated_at: string;
}

export interface RepairJob {
  id: number;
  vehicle_id: number;
  status: string;
  total_estimated_cost: string;
  start_date: string | null;
  end_date: string | null;
  created_at: string;
  updated_at: string;
  vehicle: Vehicle;
  services: Service[] | null;
  repair_job_services?: any[] | null;
  invoice: Invoice | null;
  rating?: RepairRating | null;
  customer_information: CustomerInformation | null;
}

