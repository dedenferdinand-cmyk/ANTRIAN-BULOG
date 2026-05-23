export interface QueueItem {
  id: string;
  ticketNumber: string;
  timestamp: string;
  status: 'Antre' | 'Dipanggil' | 'Selesai' | 'Terlewat';
  calledAt?: string;
}

export interface DistributionSchedule {
  title: string;
  date: string;
  timeRange: string;
  notes: string;
}

export interface DistributionStock {
  totalBerasKg: number;
  distributedBerasKg: number;
  totalMinyakLiter: number;
  distributedMinyakLiter: number;
}
