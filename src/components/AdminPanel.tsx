import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Play, RotateCcw, Check, Trash2, Plus, 
  Clock, Calendar, Sparkles, RefreshCw, Layers, Edit2, CheckCircle2, Sliders, Save, Hash
} from 'lucide-react';
import { QueueItem, DistributionSchedule, DistributionStock } from '../types';

interface AdminPanelProps {
  currentCall?: QueueItem;
  queueItems: QueueItem[];
  schedule: DistributionSchedule;
  stock: DistributionStock;
  onUpdateSchedule: (s: DistributionSchedule) => void;
  onUpdateStock: (s: DistributionStock) => void;
  onCallNext: () => void;
  onRepeatCall: () => void;
  onMarkDone: () => void;
  onAddQueueItem: (ticketNumber?: string) => void;
  onUpdateQueueItemStatus: (id: string, status: 'Antre' | 'Dipanggil' | 'Selesai' | 'Terlewat') => void;
  onDeleteQueueItem: (id: string) => void;
  onResetSystem: () => void;
  onSetSpecificActiveCall: (num: string) => void;
}

export default function AdminPanel({
  currentCall,
  queueItems,
  schedule,
  stock,
  onUpdateSchedule,
  onUpdateStock,
  onCallNext,
  onRepeatCall,
  onMarkDone,
  onAddQueueItem,
  onUpdateQueueItemStatus,
  onDeleteQueueItem,
  onResetSystem,
  onSetSpecificActiveCall
}: AdminPanelProps) {
  // Local state for editing schedule
  const [isEditingSchedule, setIsEditingSchedule] = useState(false);
  const [schedTitle, setSchedTitle] = useState(schedule.title);
  const [schedDate, setSchedDate] = useState(schedule.date);
  const [schedTime, setSchedTime] = useState(schedule.timeRange);
  const [schedNotes, setSchedNotes] = useState(schedule.notes);

  // Local state for adding custom queue number
  const [customTicketInput, setCustomTicketInput] = useState('');

  // Local states for manual manual Stock Override (To avoid auto calculation discrepancy issues)
  const [manualBerasInput, setManualBerasInput] = useState(stock.distributedBerasKg.toString());
  const [manualMinyakInput, setManualMinyakInput] = useState(stock.distributedMinyakLiter.toString());

  // Keep manual values in sync with parent when parent changes naturally
  useEffect(() => {
    setManualBerasInput(stock.distributedBerasKg.toString());
    setManualMinyakInput(stock.distributedMinyakLiter.toString());
  }, [stock.distributedBerasKg, stock.distributedMinyakLiter]);

  // Local state for manual jump ticket number
  const [jumpTicketInput, setJumpTicketInput] = useState('');

  // Submit handlings
  const handleSaveSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSchedule({
      title: schedTitle,
      date: schedDate,
      timeRange: schedTime,
      notes: schedNotes
    });
    setIsEditingSchedule(false);
  };

  const handleManualStockCorrectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedBeras = parseInt(manualBerasInput, 10);
    const parsedMinyak = parseInt(manualMinyakInput, 10);

    if (isNaN(parsedBeras) || parsedBeras < 0 || parsedBeras > stock.totalBerasKg) {
      alert(`Stok Beras terbagi harus berupa angka antara 0 dan ${stock.totalBerasKg} Kg!`);
      return;
    }

    if (isNaN(parsedMinyak) || parsedMinyak < 0 || parsedMinyak > stock.totalMinyakLiter) {
      alert(`Stok Minyak terbagi harus berupa angka antara 0 dan ${stock.totalMinyakLiter} Liter!`);
      return;
    }

    onUpdateStock({
      ...stock,
      distributedBerasKg: parsedBeras,
      distributedMinyakLiter: parsedMinyak
    });
    alert("Koreksi jumlah stok beras dan minyak terdisitribusi berhasil disimpan!");
  };

  const handleCreateCustomTicket = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNum = customTicketInput.trim().toUpperCase();
    if (!cleanNum) return;
    
    // Limits
    const numVal = parseInt(cleanNum.replace(/\D/g, ''), 10);
    if (isNaN(numVal) || numVal < 1 || numVal > 1138) {
      alert("Masukkan nomor antrean mendaftar antara 1 sampai 1138!");
      return;
    }

    const formatted = cleanNum.startsWith('A-') ? cleanNum : `A-${cleanNum}`;
    
    // Check duplication
    if (queueItems.some(item => item.ticketNumber === formatted)) {
      alert(`Nomor Antrean ${formatted} sudah didaftarkan sebelumnya di hari ini!`);
      return;
    }

    onAddQueueItem(formatted);
    setCustomTicketInput('');
  };

  const handleManualJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNum = jumpTicketInput.trim();
    if (!cleanNum) return;

    const numVal = parseInt(cleanNum, 10);
    if (isNaN(numVal) || numVal < 1 || numVal > 1138) {
      alert("Masukkan nomor panggilan antrean langsung antara 1 sampai 1138!");
      return;
    }

    onSetSpecificActiveCall(cleanNum);
    setJumpTicketInput('');
  };

  // Compute stock state percentages
  const percentBeras = (stock.distributedBerasKg / stock.totalBerasKg) * 100;
  const percentMinyak = (stock.distributedMinyakLiter / stock.totalMinyakLiter) * 100;
  const clampedPercentBeras = Math.min(Math.max(percentBeras, 0), 100);
  const clampedPercentMinyak = Math.min(Math.max(percentMinyak, 0), 100);

  // Next sequential hint
  const getNextSequentialNumber = () => {
    if (queueItems.length === 0) return 'A-1';
    // Find absolute highest number in existing items to continue sequentially
    const nums = queueItems.map(item => {
      const match = item.ticketNumber.match(/\d+/);
      return match ? parseInt(match[0], 10) : 0;
    });
    const maxNumber = Math.max(...nums, 0); 
    const nextVal = maxNumber >= 1138 ? 1 : maxNumber + 1;
    return `A-${nextVal}`;
  };

  const nextSeq = getNextSequentialNumber();

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      
      {/* LEFT COLUMN: Queue Controls & Stock & Override Panels (xl:col-span-12 or split) */}
      <div className="xl:col-span-5 space-y-6">
        
        {/* Call Desk Panel - Control Calls */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <div>
              <span className="text-[10px] uppercase font-mono tracking-wider font-bold text-slate-400 block">Console Operator</span>
              <h3 className="font-extrabold text-[#0A3D91] text-sm">Kontrol Panggilan Antrian</h3>
            </div>
            <span className="bg-emerald-50 text-emerald-800 border border-emerald-100 text-[10px] font-bold px-2.5 py-0.5 rounded font-sans uppercase">
              MEJA VERIFIKASI
            </span>
          </div>

          {/* Current Active Call Screen */}
          <div className="bg-slate-50 p-6 rounded-xl border border-slate-200 text-center space-y-2">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Antrian Sedang Dilayani</p>
            {currentCall ? (
              <div className="space-y-11">
                <div>
                  <h2 className="text-5xl font-black font-mono tracking-tight text-blue-900 leading-none">
                    {currentCall.ticketNumber}
                  </h2>
                  <span className="inline-block mt-2 font-bold text-[10px] text-amber-800 bg-amber-50 px-2.5 py-0.5 border border-amber-200 rounded">
                    SEDANG DIPANGGIL
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 font-medium bg-white rounded-lg p-2.5 border border-dashed border-slate-200 max-w-xs mx-auto">
                  <span className="font-bold text-slate-700 block mb-0.5">🚚 Jatah Paket Bantuan:</span>
                  20 Kg Beras & 4 Liter Minyak Goreng
                </div>
              </div>
            ) : (
              <div className="py-6 space-y-1.5 grayscale opacity-75">
                <p className="text-slate-400 font-bold text-xs uppercase tracking-wide font-sans">MEJA VERIFIKASI STANDBY / KOSONG</p>
                <p className="text-[10px] text-slate-400 max-w-xs mx-auto">Tidak ada nomor antrian aktif saat ini. Silakan panggil nomor berikutnya atau gunakan Panggilan Manual di bawah.</p>
              </div>
            )}
          </div>

          {/* Controls Trigger Group */}
          <div className="flex flex-col gap-2.5">
            <motion.button
              id="admin-panggil-berikutnya"
              onClick={onCallNext}
              whileHover={{ scale: 1.015 }}
              whileTap={{ scale: 0.985 }}
              className="w-full flex items-center justify-center gap-2 bg-[#0A3D91] hover:bg-blue-850 text-white py-3 px-4 rounded-xl font-extrabold text-xs cursor-pointer transition-all shadow-md shadow-blue-900/10"
            >
              <Play className="w-4 h-4 fill-white text-white" />
              <span>SIAPKAN / PANGGIL NOMOR BERIKUTNYA</span>
            </motion.button>

            <div className="grid grid-cols-2 gap-2">
              <motion.button
                id="admin-ulangi-panggilan"
                onClick={onRepeatCall}
                disabled={!currentCall}
                whileHover={currentCall ? { scale: 1.03 } : {}}
                whileTap={currentCall ? { scale: 0.97 } : {}}
                className="flex items-center justify-center gap-1.5 bg-white hover:bg-slate-50 border border-slate-200 disabled:opacity-45 disabled:cursor-not-allowed text-slate-700 py-2.5 px-3 rounded-xl font-bold text-xs cursor-pointer transition-all"
                title="Sistem pemanggilan suara digital"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>ULANGI SUARA</span>
              </motion.button>

              <motion.button
                id="admin-selesai-panggilan"
                onClick={onMarkDone}
                disabled={!currentCall}
                whileHover={currentCall ? { scale: 1.03 } : {}}
                whileTap={currentCall ? { scale: 0.97 } : {}}
                className="flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 disabled:cursor-not-allowed text-white py-2.5 px-3 rounded-xl font-bold text-xs cursor-pointer transition-all shadow-md shadow-emerald-900/10"
              >
                <Check className="w-3.5 h-3.5" />
                <span>SELESAI / AMBIL</span>
              </motion.button>
            </div>
          </div>
        </div>

        {/* NEW PANEL: MANUAL JUMP DIRECT CALL (1-1138) */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
            <Hash className="w-4 h-4 text-[#0A3D91]" />
            <h4 className="font-extrabold text-slate-800 text-xs uppercase tracking-wide">Panggilan Antrean Langsung (1-1138)</h4>
          </div>

          <form onSubmit={handleManualJumpSubmit} className="space-y-3">
            <div className="space-y-1">
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Ketik nomor antrean warga yang ingin dipanggil sekarang jika Anda melewati/mengkoreksi antrean manual.
              </p>
              <div className="relative mt-1.5">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono font-black text-sm text-slate-400">A - </span>
                <input
                  type="text"
                  maxLength={4}
                  placeholder="Ketik 1 - 1138..."
                  value={jumpTicketInput}
                  onChange={(e) => setJumpTicketInput(e.target.value.replace(/\D/g, ''))}
                  className="w-full pl-10 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold tracking-wider text-blue-900 focus:outline-none focus:border-blue-700 focus:bg-white font-mono"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={!jumpTicketInput}
              className="w-full py-2 bg-[#0A3D91] hover:bg-blue-800 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-black rounded-lg transition-colors cursor-pointer"
            >
              Sebut & Panggil Karcis A-{jumpTicketInput || '...'}
            </button>
          </form>
        </div>

        {/* Stock & Inventory Panel (Bera 20 Kg and Minyak 4 Ltr) */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-5">
          <div className="border-b border-slate-100 pb-2">
            <span className="text-[10px] uppercase font-mono tracking-wider font-bold text-slate-400 block">Inventaris Bulog & Desa</span>
            <h3 className="font-extrabold text-slate-800 text-sm">Monitoring Stok Bantuan Pangan</h3>
          </div>

          <div className="space-y-4">
            {/* Beras Section */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-end text-[11px] font-semibold">
                <span className="text-slate-600">🍞 Beras Cadangan Pemerintah</span>
                <span className="text-blue-700 font-bold font-mono">
                  {stock.distributedBerasKg.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")} / {stock.totalBerasKg.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")} Kg ({clampedPercentBeras.toFixed(1)}%)
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                <div 
                  className="bg-blue-600 h-2 rounded-full transition-all duration-500 ease-out"
                  style={{ width: `${clampedPercentBeras}%` }}
                ></div>
              </div>
              <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                <span>Sisa: {Math.max(0, stock.totalBerasKg - stock.distributedBerasKg).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")} Kg</span>
                <span>Terdistribusi: {stock.distributedBerasKg.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")} Kg</span>
              </div>
            </div>

            {/* Minyak Section */}
            <div className="space-y-1.5 pt-1">
              <div className="flex justify-between items-end text-[11px] font-semibold">
                <span className="text-slate-600">🌻 Minyak Goreng Tambahan</span>
                <span className="text-emerald-700 font-bold font-mono">
                  {stock.distributedMinyakLiter.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")} / {stock.totalMinyakLiter.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")} Liter ({clampedPercentMinyak.toFixed(1)}%)
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                <div 
                  className="bg-emerald-600 h-2 rounded-full transition-all duration-500 ease-out"
                  style={{ width: `${clampedPercentMinyak}%` }}
                ></div>
              </div>
              <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                <span>Sisa: {Math.max(0, stock.totalMinyakLiter - stock.distributedMinyakLiter).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")} Ltr</span>
                <span>Terdistribusi: {stock.distributedMinyakLiter.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")} Ltr</span>
              </div>
            </div>

            {/* NEW SECTION: MANUAL STOCK LEVEL DISCREPANCY OVERRIDE */}
            <form onSubmit={handleManualStockCorrectSubmit} className="bg-amber-50/50 p-4 rounded-xl border border-amber-200/60 text-xs space-y-3">
              <div className="flex items-center gap-1.5 text-amber-800 font-bold">
                <Sliders className="w-3.5 h-3.5" />
                <span>Koreksi Manual Stok Terbagi</span>
              </div>
              
              <p className="text-[10px] text-amber-900/65 leading-tight">
                Gunakan formulir ini untuk menyamakan stok terdistribusi digital dengan fisik gudang agar tidak terjadi ketidaksesuaian jumlah porsi bansos otomatis.
              </p>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[9px] font-bold text-slate-400 uppercase">Beras Terbagi (Kg)</label>
                  <input
                    type="number"
                    value={manualBerasInput}
                    onChange={(e) => setManualBerasInput(e.target.value)}
                    className="w-full px-2 py-1.5 bg-white border border-slate-200 rounded text-xs font-mono font-bold text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-bold text-slate-400 uppercase">Minyak Terbagi (Ltr)</label>
                  <input
                    type="number"
                    value={manualMinyakInput}
                    onChange={(e) => setManualMinyakInput(e.target.value)}
                    className="w-full px-2 py-1.5 bg-white border border-slate-200 rounded text-xs font-mono font-bold text-slate-800"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-[10px] rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1"
              >
                <Save className="w-3 h-3" />
                Simpan Koreksi Akumulasi Stok fisik
              </button>
            </form>
          </div>
        </div>

        {/* Danger Zone: Reset Tool */}
        <div className="p-4 bg-red-50 rounded-2xl border border-red-200/60 flex items-center justify-between text-xs">
          <div className="space-y-0.5">
            <p className="font-bold text-red-900">Ulangi Mesin Simulasi</p>
            <p className="text-slate-500 text-[11px]">Hapus antrean & kembalikan data awal.</p>
          </div>
          <button
            id="admin-reset-database"
            onClick={onResetSystem}
            className="px-3 py-1.5 bg-white hover:bg-red-50 text-red-700 rounded-lg border border-red-200 font-bold flex items-center gap-1 cursor-pointer transition-colors"
          >
            <RefreshCw className="w-3 h-3" />
            Reset
          </button>
        </div>

      </div>

      {/* RIGHT COLUMN: Date/Time Scheduler & Queue Log List (xl:col-span-7) */}
      <div className="xl:col-span-7 space-y-6">

        {/* Configuration: Date & Time Scheduler Card */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-blue-700" />
              <h3 className="font-extrabold text-slate-800 text-sm">Pengaturan Tanggal & Waktu Pelayanan</h3>
            </div>
            {!isEditingSchedule && (
              <button
                id="btn-edit-schedule"
                onClick={() => setIsEditingSchedule(true)}
                className="px-2.5 py-1 text-xs border border-slate-200 rounded-lg font-bold text-slate-600 hover:bg-slate-50 flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Edit2 className="w-3 h-3" />
                Ubah Jadwal
              </button>
            )}
          </div>

          {isEditingSchedule ? (
            <form onSubmit={handleSaveSchedule} className="space-y-3.5 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase">Nama Kegiatan / Judul</label>
                  <input
                    type="text"
                    value={schedTitle}
                    onChange={(e) => setSchedTitle(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase">Hari / Tanggal Acara</label>
                  <input
                    type="text"
                    value={schedDate}
                    onChange={(e) => setSchedDate(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase">Jam Pelayanan / Jam Operasional</label>
                  <input
                    type="text"
                    value={schedTime}
                    onChange={(e) => setSchedTime(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase">Catatan Petunjuk</label>
                  <input
                    type="text"
                    value={schedNotes}
                    onChange={(e) => setSchedNotes(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-1 border-t border-slate-250">
                <button
                  type="button"
                  onClick={() => {
                    setSchedTitle(schedule.title);
                    setSchedDate(schedule.date);
                    setSchedTime(schedule.timeRange);
                    setSchedNotes(schedule.notes);
                    setIsEditingSchedule(false);
                  }}
                  className="px-3.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-500 cursor-pointer hover:bg-slate-100 transition-all"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 bg-blue-700 hover:bg-blue-800 text-white font-bold text-xs rounded-lg cursor-pointer transition-all shadow-sm"
                >
                  Simpan Jadwal
                </button>
              </div>
            </form>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl space-y-0.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Nama Kegiatan</span>
                <span className="font-extrabold text-slate-800 block line-clamp-1">{schedule.title}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl space-y-0.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Hari / Tanggal</span>
                <span className="font-extrabold text-slate-800 block">{schedule.date}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl space-y-0.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Jam Pelayanan</span>
                <span className="font-extrabold text-emerald-700 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {schedule.timeRange}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Generate Tickets & Custom Input Controller */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-4">
          <div>
            <span className="text-[10px] uppercase font-mono tracking-wider font-bold text-slate-400 block pointer-events-none">Manajemen Seri Antrean</span>
            <h3 className="font-extrabold text-slate-800 text-sm">Registrasi Cetak Antrean Pelayanan</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
            {/* Instant Sequential Printer */}
            <div className="border border-slate-100 bg-slate-50 p-4 rounded-xl space-y-2 text-center md:text-left">
              <div className="space-y-0.5">
                <span className="text-[9px] uppercase font-mono text-slate-400 font-extrabold block">Metode Cetak Cepat</span>
                <span className="text-xs font-bold text-slate-700 block">Nomor Berikutnya: <span className="font-mono text-blue-700 text-sm font-black">{nextSeq}</span></span>
              </div>
              <button
                id="btn-generate-next-ticket"
                onClick={() => onAddQueueItem()}
                className="w-full flex items-center justify-center gap-1.5 px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-xs font-black rounded-lg cursor-pointer transition-colors"
                title="Daftarkan karcis berikutnya secara urut"
              >
                <Plus className="w-4 h-4" />
                Daftarkan Antrean {nextSeq}
              </button>
            </div>

            {/* Custom Manual Register Input (Limits A-1 to A-1138) */}
            <form onSubmit={handleCreateCustomTicket} className="border border-slate-100 bg-slate-50 p-4 rounded-xl space-y-2">
              <span className="text-[9px] uppercase font-mono text-slate-400 font-extrabold block">Pendaftaran Nomor Acak / Manual (1-1138)</span>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 font-mono font-bold text-xs text-slate-400">A-</span>
                  <input
                    type="text"
                    maxLength={4}
                    placeholder="1 s/d 1138..."
                    value={customTicketInput}
                    onChange={(e) => setCustomTicketInput(e.target.value.replace(/\D/g, ''))}
                    className="w-full pl-7 pr-2 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold focus:outline-none focus:border-blue-700 font-mono text-slate-800"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!customTicketInput.trim()}
                  className="px-4 py-1.5 bg-blue-700 hover:bg-blue-800 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold rounded-lg cursor-pointer transition-colors"
                >
                  Daftarkan
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* List of All Queues Table */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 flex flex-col space-y-4">
          <div className="flex justify-between items-center border-b border-slate-100 pb-3">
            <div>
              <span className="text-[10px] uppercase font-mono tracking-wider font-bold text-slate-400 block pointer-events-none font-sans">Database Antrean</span>
              <h3 className="font-extrabold text-[#0A3D91] text-sm">Daftar Antrean Terdaftar Hari Ini</h3>
            </div>
            <span className="bg-blue-50 text-blue-700 font-sans border border-blue-100 text-[10px] font-black px-2.5 py-1 rounded">
              TOTAL: {queueItems.length} Nomor
            </span>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl relative">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold text-[10px] uppercase tracking-wider">
                  <th className="py-2.5 px-4">Nomor Karcis</th>
                  <th className="py-2.5 px-4 font-sans">Registrasi Masuk</th>
                  <th className="py-2.5 px-4">Status Antrean</th>
                  <th className="py-2.5 px-4 text-right">Aksi Operator</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {queueItems.length > 0 ? (
                  [...queueItems].reverse().map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-3 px-4 font-mono font-extrabold text-blue-900 text-sm">
                        {item.ticketNumber}
                      </td>
                      <td className="py-3 px-4 text-slate-500 font-mono">
                        {new Date(item.timestamp).toLocaleTimeString('id-ID', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })} WIB
                      </td>
                      <td className="py-3 px-4">
                        {item.status === 'Dipanggil' ? (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-black uppercase text-amber-800 bg-amber-50 border border-amber-200 animate-pulse">
                            📢 Dipanggil
                          </span>
                        ) : item.status === 'Selesai' ? (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-bold uppercase text-emerald-800 bg-emerald-50 border border-emerald-200">
                            ✅ Selesai (Beras 20kg + Minyak 4L)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-medium uppercase text-slate-500 bg-slate-100 border border-slate-200">
                            ⏳ Antre
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex justify-end gap-1.5">
                          {item.status !== 'Selesai' && (
                            <button
                              id={`queue-action-call-${item.id}`}
                              onClick={() => {
                                onUpdateQueueItemStatus(item.id, 'Dipanggil');
                              }}
                              className="px-2 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[10px] font-extrabold rounded cursor-pointer transition-colors"
                              title="Panggil Antrean Ini ke Layar Monitor TV"
                            >
                              Panggil
                            </button>
                          )}
                          {item.status !== 'Selesai' ? (
                            <button
                              id={`queue-action-done-${item.id}`}
                              onClick={() => onUpdateQueueItemStatus(item.id, 'Selesai')}
                              className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[10px] font-bold rounded cursor-pointer transition-colors"
                              title="Beri Beras + Minyak & Tandai Selesai"
                            >
                              Selesai
                            </button>
                          ) : (
                            <button
                              id={`queue-action-revert-${item.id}`}
                              onClick={() => onUpdateQueueItemStatus(item.id, 'Antre')}
                              className="px-2 py-1 bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-250 text-[10px] font-bold rounded cursor-pointer transition-colors"
                              title="Kembalikan nomor ini ke daftar tunggu"
                            >
                              Batal Selesai
                            </button>
                          )}
                          <button
                            id={`queue-action-delete-${item.id}`}
                            onClick={() => onDeleteQueueItem(item.id)}
                            className="p-1 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded cursor-pointer transition-colors"
                            title="Hapus Nomor Antrean"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="py-12 text-center text-slate-400 font-medium">
                      Belum ada antrean terdaftar. Gunakan Cetak Cepat atau Pendaftaran Manual untuk menambahkan nomor baru.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          
          <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium">
            <p>Menampilkan {queueItems.length} data antrean</p>
            <div className="flex gap-2.5 font-sans">
              <span className="font-bold text-emerald-700">Terlayani: {queueItems.filter(q => q.status === 'Selesai').length}</span>
              <span>•</span>
              <span className="font-bold text-amber-700">Menunggu: {queueItems.filter(q => q.status === 'Antre').length}</span>
              <span>•</span>
              <span className="font-bold text-blue-700">Panggilan Aktif: {queueItems.filter(q => q.status === 'Dipanggil').length}</span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
