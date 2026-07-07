export interface StoredRepairRegistrationData {
    brand: string;
    model: string;
    body_type: string;
    engine_type: string;
    transmission: string;
    chassis_number: string;
    plate_number: string;
    image: string;
    status: string;
    image_url: string;
    service_ids: number[] | null;
    service_items?: Record<number, number[]>;
}