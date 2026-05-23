import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Volume2, ChevronRight, Clock, Users, ArrowRight, Hourglass, ShieldCheck, Sparkles } from 'lucide-react';
import { QueueItem } from '../types';

interface QueueMonitorProps {
  currentCall?: QueueItem;
  queueItems: QueueItem[];
  speakQueueNotification: (ticket: string) => void;
  isMuted: boolean;
  onToggleMute: () => void;
}

// Sound wave equalizer component for female voice active state
function VoiceEqualizer() {
  const bars = [0.8, 0.4, 0.9, 0.6, 0.7, 0.4, 0.85, 0.5, 0.3, 0.65, 0.8];
  return (
    <div className="flex items-center justify-center gap-1 h-8 my-2">
      {bars.map((heightFactor, i) => (
        <motion.span
          key={i}
          className="w-1 rounded-full bg-gradient-to-t from-blue-700 via-blue-500 to-emerald-400"
          initial={{ height: "4px" }}
          animate={{ 
            height: ["4px", `${heightFactor * 32}px`, "4px"],
          }}
          transition={{
            duration: 0.7 + i * 0.08,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
}

// Sparkle particle details drifting subtly next to queue screen
function VillageSparkles() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden select-none opacity-40">
      {[1, 2, 3, 4, 5].map((id) => (
        <motion.div
          key={id}
          className="absolute w-2 h-2 rounded-full bg-[#0A3D91]/20 text-blue-600/30 flex items-center justify-center font-bold font-mono text-[8px]"
          style={{
            left: `${15 + id * 15}%`,
            top: `${10 + (id * 17) % 80}%`,
          }}
          animate={{
            y: [0, -35, 0],
            x: [0, 10, 0],
            opacity: [0.1, 0.8, 0.1],
            scale: [0.8, 1.2, 0.8],
          }}
          transition={{
            duration: 6 + id * 1.5,
            repeat: Infinity,
            ease: "easeInOut",
            delay: id * 0.4,
          }}
        >
          🌾
        </motion.div>
      ))}
    </div>
  );
}

export default function QueueMonitor({
  currentCall,
  queueItems,
  speakQueueNotification,
  isMuted,
  onToggleMute
}: QueueMonitorProps) {
  const [pulseWave, setPulseWave] = useState(false);

  // Filter next queued items in line
  const upcomingQueues = queueItems
    .filter(item => item.status === 'Antre')
    .slice(0, 5); // display the next 5

  // Monitor voice announcement trigger
  useEffect(() => {
    if (currentCall && currentCall.status === 'Dipanggil') {
      setPulseWave(true);
      const timer = setTimeout(() => setPulseWave(false), 5000);
      return () => clearTimeout(timer);
    }
  }, [currentCall]);

  // Formulate dynamic wait estimation
  const waitMinutesPerPerson = 4;
  const waitingCount = queueItems.filter(item => item.status === 'Antre').length;
  const estimatedWaitStr = waitingCount > 0 
    ? `~${waitingCount * waitMinutesPerPerson} Menit` 
    : '0 Menit';

  const handleSpeakerClick = () => {
    if (currentCall) {
      speakQueueNotification(currentCall.ticketNumber);
      setPulseWave(true);
      setTimeout(() => setPulseWave(false), 4500);
    }
  };

  return (
    <div className="space-y-6">
      {/* Autoplay Sound Warning Tip */}
      <motion.div 
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl p-4 text-xs font-semibold flex items-center justify-between gap-3 shadow-sm"
      >
        <div className="flex items-center gap-2">
          <Volume2 className="w-5 h-5 text-amber-600 shrink-0" />
          <p className="leading-relaxed">
            <strong>Petunjuk Suara:</strong> Klik/sentuh area mana saja pada layar Laptop Monitor ini sekali di awal agar browser mengizinkan suara pemanggilan antrean (Voice Call) berbunyi otomatis saat dipanggil dari HP!
          </p>
        </div>
      </motion.div>

      {/* Informative Header Grid with staggered entry */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="bg-white p-5 rounded-2xl hover:shadow-md transition-all border border-slate-200 flex items-center gap-4 relative overflow-hidden group"
        >
          <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-700 transition-transform group-hover:scale-110">
            <Clock className="w-6 h-6 text-blue-650" />
          </div>
          <div>
            <span className="text-[10px] font-extrabold text-slate-400 block uppercase tracking-wide">ESTIMASI ANTRIAN</span>
            <span id="monitor-wait-time" className="text-xl font-black font-mono text-slate-800 tracking-tight block mt-0.5">{estimatedWaitStr}</span>
          </div>
          <div className="absolute right-3 top-3 w-5 h-5 opacity-10">
            <Sparkles className="w-full h-full text-blue-600" />
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.08 }}
          className="bg-white p-5 rounded-2xl hover:shadow-md transition-all border border-slate-200 flex items-center gap-4 relative overflow-hidden group"
        >
          <div className="w-12 h-12 rounded-2xl bg-amber-50 flex items-center justify-center text-amber-600 transition-transform group-hover:scale-110">
            <Users className="w-6 h-6 text-amber-500" />
          </div>
          <div>
            <span className="text-[10px] font-extrabold text-slate-400 block uppercase tracking-wide">ANTREAN MENUNGGU</span>
            <span id="monitor-waiting-count" className="text-xl font-black font-mono text-slate-800 tracking-tight block mt-0.5">{waitingCount} Orang</span>
          </div>
          <div className="absolute right-3 top-3 w-5 h-5 opacity-10">
            <Sparkles className="w-full h-full text-amber-600" />
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.16 }}
          className="bg-white p-5 rounded-2xl hover:shadow-md transition-all border border-slate-200 flex items-center gap-4 relative overflow-hidden group"
        >
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600 transition-transform group-hover:scale-110">
            <ShieldCheck className="w-6 h-6 text-emerald-600" />
          </div>
          <div>
            <span className="text-[10px] font-extrabold text-slate-400 block uppercase tracking-wide">LOKASI PELAYANAN</span>
            <span className="text-lg font-black font-sans text-slate-800 tracking-tight block mt-0.5">MEJA VERIFIKASI</span>
          </div>
          <div className="absolute right-3 top-3 w-5 h-5 opacity-10">
            <Sparkles className="w-full h-full text-emerald-600" />
          </div>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Main TV Screen: Displays large ticket call in Clean Minimalism White Style */}
        <div className="lg:col-span-8 flex flex-col justify-between bg-white rounded-3xl p-6 md:p-8 shadow-md border border-slate-250 text-slate-800 relative overflow-hidden min-h-[460px]">
          
          {/* Drifting particles background */}
          <VillageSparkles />

          {/* Active Call Ripple Waves */}
          {currentCall && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden select-none z-0">
              {[1, 2, 3].map((index) => (
                <motion.div
                  key={index}
                  className="absolute rounded-full border border-blue-500/10 bg-blue-500/[0.015]"
                  style={{ width: 340, height: 340 }}
                  animate={{
                    scale: [1, 2.5],
                    opacity: [0.5, 0],
                  }}
                  transition={{
                    duration: 3.5,
                    repeat: Infinity,
                    delay: (index - 1) * 1.1,
                    ease: "linear",
                  }}
                />
              ))}
            </div>
          )}

          <div className="relative flex justify-between items-center pb-4 border-b border-slate-100 z-10">
            <div className="space-y-1">
              <span className="text-[10px] font-black font-mono text-blue-700 bg-blue-50 px-3.5 py-1 rounded-full border border-blue-100 tracking-widest uppercase">
                MONITOR UTAMA PELAYANAN
              </span>
              <p className="text-[9px] font-extrabold font-mono text-slate-400 mt-1 uppercase tracking-wider">AULA DESA WARGALUYU • ARJASARI • KAB. BANDUNG</p>
            </div>

            {/* Speaking Status bar */}
            <div className="flex items-center gap-3">
              <AnimatePresence>
                {pulseWave && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full"
                  >
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                    <span className="text-[9px] uppercase font-mono text-emerald-800 font-extrabold tracking-wider">PANGGILAN AKTIF</span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Voice Mute Toggle */}
              <button
                id="btn-toggle-mute"
                onClick={onToggleMute}
                className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                  isMuted 
                    ? 'border-red-200 bg-red-50 text-red-600 hover:bg-red-100' 
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
                title={isMuted ? "Aktifkan Suara" : "Bisukan Suara"}
              >
                <Volume2 className={`w-4 h-4 ${isMuted ? 'opacity-40 line-through text-red-600' : ''}`} />
              </button>
            </div>
          </div>

          {/* Large Screen Center Call Area */}
          <div className="py-12 md:py-16 flex flex-col items-center justify-center text-center relative z-10">
            {currentCall ? (
              <div className="space-y-6 w-full">
                <span className="text-xs font-extrabold uppercase tracking-widest text-[#0A3D91] font-mono bg-blue-50/70 border border-blue-100 px-4 py-1.5 rounded-full inline-block">
                  📢 NOMOR ANTRIAN SEKARANG
                </span>

                <div className="relative py-2 flex flex-col items-center justify-center">
                  <motion.h1 
                    key={currentCall.ticketNumber}
                    initial={{ scale: 0.8, opacity: 0, y: 15 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    transition={{ type: "spring", stiffness: 200, damping: 18 }}
                    className="text-8xl md:text-9xl font-black font-mono tracking-tight text-blue-900 led-glow"
                  >
                    {currentCall.ticketNumber}
                  </motion.h1>

                  {/* Visual Spectrum Sound waves running during vocalization */}
                  {pulseWave && <VoiceEqualizer />}
                </div>

                {/* Main Instruction details without interactive speaker buttons */}
                <div className="flex flex-col items-center gap-2">
                  <p className="text-xs text-slate-500 font-bold font-sans uppercase tracking-widest mt-1 flex flex-col items-center gap-2">
                    <span>SILAKAN MENUJU KE:</span>
                    <span className="text-emerald-800 font-black text-lg bg-emerald-50 px-5 py-1.5 rounded-full border border-emerald-100">MEJA VERIFIKASI</span>
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="w-16 h-16 rounded-3xl bg-slate-50 flex items-center justify-center text-slate-450 mx-auto border border-slate-200 shadow-inner">
                  <Hourglass className="w-8 h-8 animate-spin text-blue-800" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-slate-800 uppercase tracking-widest">AULA STANDBY / STANDING BY</h3>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto">
                    Petugas pelayanan desa sedang mempersiapkan panggilan nomor antrean selanjutnya.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* TV Footer details */}
          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row justify-between items-center text-[10px] font-mono text-slate-400 gap-2 relative z-10 w-full">
            <p className="font-semibold text-slate-400">SISTEM ANTRIAN KARCIS PINTAR • DESA WARGALUYU</p>
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5 font-bold text-slate-500">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                STOK BANSOS: SIAP SALUR
              </span>
              <span className="flex items-center gap-1.5 font-bold text-blue-700">
                <span className="w-2 h-2 rounded-full bg-blue-600 animate-ping"></span>
                MEJA VERIFIKASI ONLINE
              </span>
            </div>
          </div>
        </div>

        {/* Ticker of upcoming queue numbers (running queue system) */}
        <div className="lg:col-span-4 bg-white rounded-3xl p-6 shadow-md border border-slate-200 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-[#0A3D91]" />
                <h3 className="font-extrabold text-slate-800 text-sm">Daftar Antrean Berikutnya</h3>
              </div>
              <span className="bg-blue-50 text-blue-800 border border-blue-100 font-mono text-xs font-black px-2.5 py-0.5 rounded-full">
                {waitingCount} Antre
              </span>
            </div>

            {/* List of 5 upcoming queue numbers with staggered micro animations */}
            <div className="space-y-2.5 min-h-[250px] relative">
              <AnimatePresence mode="popLayout">
                {upcomingQueues.length > 0 ? (
                  upcomingQueues.map((item, index) => (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, x: 25, scale: 0.95 }}
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      exit={{ opacity: 0, x: -25, scale: 0.95 }}
                      transition={{ 
                        type: "spring",
                        stiffness: 260,
                        damping: 22,
                        delay: index * 0.05 
                      }}
                      className={`flex items-center justify-between p-3.5 rounded-2xl border transition-all ${
                        index === 0 
                          ? 'bg-blue-50/70 border-blue-250 text-blue-900 ring-2 ring-blue-600/10 shadow-sm'
                          : 'bg-slate-50/50 border-slate-200 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className={`w-8 h-8 rounded-xl font-black flex items-center justify-center text-xs ${
                          index === 0 ? 'bg-blue-700 text-white' : 'bg-slate-250 text-slate-600'
                        }`}>
                          {index + 1}
                        </span>
                        <div>
                          <p className="font-mono font-black text-slate-800 text-lg leading-tight">{item.ticketNumber}</p>
                          <p className="text-[10px] text-slate-400 font-bold font-mono">MEJA VERIFIKASI</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {index === 0 ? (
                          <span className="text-[9px] font-black text-blue-800 uppercase flex items-center gap-0.5 bg-blue-100 border border-blue-200 px-2 py-0.5 rounded animate-pulse">
                            BERIKUTNYA
                            <ArrowRight className="w-3 h-3 text-blue-800" />
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400 font-bold font-mono bg-slate-150 px-2 py-0.5 rounded">
                            ~{index * waitMinutesPerPerson} mnt
                          </span>
                        )}
                      </div>
                    </motion.div>
                  ))
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-4">
                    <p className="text-slate-400 text-xs font-bold uppercase tracking-wider">TIDAK ADA ANTRIAN MENUNGGU</p>
                    <p className="text-[10px] text-slate-400 mt-1 max-w-xxs">Gunakan Panel Admin untuk mendaftarkan atau memanggil antrean baru.</p>
                  </div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Touchscreen marquee help banner */}
          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
            <span className="font-bold uppercase tracking-wide text-[10px]">Informasi Penyaluran</span>
            <span className="flex items-center gap-1 text-[#0A3D91] font-extrabold text-[10px]">
              KPM Ramah & Tertib
              <ChevronRight className="w-3.5 h-3.5 text-[#0A3D91]" />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
