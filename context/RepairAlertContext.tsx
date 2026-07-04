import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { router } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import StatusModal from "@/components/StatusModal";
import { getEcho } from "@/services/echo";
import { useAuth } from "./AuthContext";

type RepairAlertPayload = {
  repairJobId: number;
  title: string;
  message: string;
};

type RepairAlertContextValue = {
  showRepairAlert: (payload: RepairAlertPayload) => void;
  dismissRepairAlert: () => void;
};

const RepairAlertContext = createContext<RepairAlertContextValue | undefined>(
  undefined
);

export function RepairAlertProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, user } = useAuth();
  const queryClient = useQueryClient();
  const [alert, setAlert] = useState<RepairAlertPayload | null>(null);

  const showRepairAlert = useCallback((payload: RepairAlertPayload) => {
    setAlert(payload);
  }, []);

  const dismissRepairAlert = useCallback(() => {
    setAlert(null);
  }, []);

  const viewRepairJob = useCallback(() => {
    const repairJobId = alert?.repairJobId;
    setAlert(null);
    if (repairJobId) {
      router.push(`/repair-jobs/${repairJobId}`);
    }
  }, [alert?.repairJobId]);

  useEffect(() => {
    if (!isAuthenticated || !user?.id || user.role !== "customer") {
      return;
    }

    let mounted = true;
    let userChannel: { stopListening: (event: string) => void } | null = null;

    (async () => {
      try {
        const echo = await getEcho();
        if (!echo || !mounted) return;

        userChannel = echo
          .private(`App.Models.User.${user.id}`)
          .listen(
            ".repair.job.assigned",
            (data: {
              repair_job_id?: number;
              title?: string;
              message?: string;
            }) => {
              if (!data.repair_job_id) return;

              showRepairAlert({
                repairJobId: Number(data.repair_job_id),
                title: data.title ?? "Repair Job Assigned",
                message:
                  data.message ??
                  `Technicians have been assigned to Ticket #${data.repair_job_id}.`,
              });

              queryClient.invalidateQueries({
                queryKey: ["repairJob", Number(data.repair_job_id)],
              });
              queryClient.invalidateQueries({ queryKey: ["my-repairs"] });
            }
          );
      } catch (error) {
        console.warn("Repair assignment alert listener failed:", error);
      }
    })();

    return () => {
      mounted = false;
      userChannel?.stopListening(".repair.job.assigned");
    };
  }, [isAuthenticated, user?.id, user?.role, queryClient, showRepairAlert]);

  const value = useMemo(
    () => ({ showRepairAlert, dismissRepairAlert }),
    [showRepairAlert, dismissRepairAlert]
  );

  return (
    <RepairAlertContext.Provider value={value}>
      {children}
      <StatusModal
        visible={alert !== null}
        variant="info"
        title={alert?.title ?? "Repair Job Assigned"}
        message={alert?.message ?? ""}
        buttonLabel="View repair job"
        onDismiss={viewRepairJob}
        onBackdropPress={dismissRepairAlert}
      />
    </RepairAlertContext.Provider>
  );
}

export function useRepairAlert() {
  const context = useContext(RepairAlertContext);
  if (!context) {
    throw new Error("useRepairAlert must be used within RepairAlertProvider");
  }
  return context;
}
