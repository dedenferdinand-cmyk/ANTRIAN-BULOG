import { DistributionSchedule, DistributionStock, QueueItem } from './types';

// Seed queue items representing current progress reaching toward the 1,138th recipient
export const getInitialQueueItems = (): QueueItem[] => {
  const baseTime = Date.now();
  return [
    { 
      id: 'q-next-1', 
      ticketNumber: 'A-1', 
      timestamp: new Date(baseTime - 3 * 60 * 1000).toISOString(), 
      status: 'Antre' 
    },
    { 
      id: 'q-next-2', 
      ticketNumber: 'A-2', 
      timestamp: new Date(baseTime - 2 * 60 * 1000).toISOString(), 
      status: 'Antre' 
    },
    { 
      id: 'q-next-3', 
      ticketNumber: 'A-3', 
      timestamp: new Date(baseTime - 1 * 60 * 1000).toISOString(), 
      status: 'Antre' 
    }
  ];
};

export const DEFAULT_SCHEDULE: DistributionSchedule = {
  title: 'Penyaluran Beras & Minyak Desa Wargaluyu',
  date: 'Jumat, 22 Mei 2026',
  timeRange: '08:00 - 15:30 WIB',
  notes: 'Setiap KPM menerima bantuan pangan berupa jatah 20 Kg Beras & 4 Liter Minyak Goreng. Total kuota terdaftar: 1.138 KPM.'
};

// 1,138 KPM * 20 Kg Beras = 22,760 Kg
// 1,138 KPM * 4 Ltr Minyak = 4,552 Liters
export const DEFAULT_STOCK: DistributionStock = {
  totalBerasKg: 22760,       // Max Rice stock for 1138 KPM
  distributedBerasKg: 0,     // Starts at 0 Kg (0%)
  totalMinyakLiter: 4552,    // Max Oil stock for 1138 KPM
  distributedMinyakLiter: 0  // Starts at 0 Liters (0%)
};
