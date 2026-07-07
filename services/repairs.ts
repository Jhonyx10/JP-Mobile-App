import { RepairJob } from "@/types/repair";
import type { RepairRating } from "@/types/rating";
import type { WorkerDashboard } from "@/types/workerDashboard";
import { api } from "./api";
import { tokenStorage } from './tokenStorage';

export const getMyRepairs = async ({ params = {} } = {}): Promise<RepairJob[]> => {
    const user = await tokenStorage.getUser();
    const user_id = user?.id;

    // Log the exact ID being used
    console.log("Fetching repairs for user_id:", user_id); 
    
    if (!user_id) {
        throw new Error('No authenticated user found');
    }

    try {
        const response = await api.get<RepairJob[]>(
            `/repair-jobs/customer/${user_id}`,
            { params }
        );
        // Log the actual response structure
        console.log("API Response:", JSON.stringify(response.data, null, 2));
        
        return response.data || [];
    } catch (error) {
        console.error('Failed to fetch repair jobs:', error);
        throw error;
    }
};

export const getRepairID = async ({ id }: { id: number }): Promise<RepairJob> => {
    const { data } = await api.get<RepairJob>(`/repair-jobs/${id}`);
    return data;
};

export const getWorkerJobs = async (): Promise<RepairJob[]> => {
    const user = await tokenStorage.getUser();

    if (!user?.id) {
        throw new Error('No authenticated user found');
    }

    const { data } = await api.get<RepairJob[]>(`/repair-jobs/worker/${user.id}`);
    return data ?? [];
};

export const getWorkerDashboard = async (): Promise<WorkerDashboard> => {
    const user = await tokenStorage.getUser();

    if (!user?.id) {
        throw new Error('No authenticated user found');
    }

    const { data } = await api.get<WorkerDashboard>(`/repair-jobs/worker/${user.id}/dashboard`);
    return data;
};

export const startRepairService = async (
    repairJobId: number,
    repairJobServiceId: number
): Promise<RepairJob> => {
    const { data } = await api.patch<RepairJob>(
        `/repair-jobs/${repairJobId}/services/${repairJobServiceId}/start`
    );
    return data;
};

export const completeRepairService = async (
    repairJobId: number,
    repairJobServiceId: number
): Promise<RepairJob> => {
    const { data } = await api.patch<RepairJob>(
        `/repair-jobs/${repairJobId}/services/${repairJobServiceId}/complete`
    );
    return data;
};

export const rateRepairJob = async (payload: {
    repair_id: number;
    rating: number;
    comment?: string | null;
}): Promise<RepairRating> => {
    const { data } = await api.post<RepairRating>(
        "/rate/repair-job",
        payload
    );
    return data;
};