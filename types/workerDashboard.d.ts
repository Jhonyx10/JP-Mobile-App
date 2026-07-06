export type BarChartItem = {
  label: string;
  value: number;
};

export type WorkerDashboard = {
  summary: {
    active: number;
    assigned: number;
    in_progress: number;
    completed: number;
    tasks_assigned: number;
  };
  by_status: BarChartItem[];
  by_service: BarChartItem[];
  weekly: BarChartItem[];
};
