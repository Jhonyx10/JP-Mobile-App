export interface RepairRating {
  id: number;
  repair_id: number;
  rating: number;
  comment: string | null;
  created_at: string;
  updated_at: string;
}
