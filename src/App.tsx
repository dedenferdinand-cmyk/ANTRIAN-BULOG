import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Monitor, ShieldAlert, Award, Volume2, Landmark, Radio, Lock, Unlock, LockKeyhole, X, Eye, EyeOff
} from 'lucide-react';
import { QueueItem, DistributionSchedule, DistributionStock } from './types';
import { getInitialQueueItems, DEFAULT_SCHEDULE, DEFAULT_STOCK } from './data';
import QueueMonitor from './components/QueueMonitor';
import AdminPanel from './components/AdminPanel';
import { 
  getSupabaseConfig, 
  getSupabaseClient, 
  fetchState, 
  saveState 
} from './supabaseClient';
import SupabaseSyncPanel from './components/SupabaseSyncPanel';

export default function App() {
  // Tabs: 'monitor' (announcement), 'admin' (operator desk control)
  const [activeTab, setActiveTab ] = useState<'monitor' | 'admin'>('monitor');
  
  // PIN Verification States
  const [showPinModal, setShowPinModal] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [showPinChar, setShowPinChar] = useState(false);

  // States stored in LocalStorage & Supabase
  const [queueItems, setQueueItems] = useState<QueueItem[]>([]);
  const [schedule, setSchedule] = useState<DistributionSchedule>(DEFAULT_SCHEDULE);
  const [stock, setStock] = useState<DistributionStock>(DEFAULT_STOCK);
  const [isMuted, setIsMuted] = useState(false);

  // Check if standard Solo Monitor Mode is active (e.g. view=monitor)
  const [isSoloMonitor, setIsSoloMonitor] = useState(false);

  // Supabase Sync States
  const [supabaseSyncStatus, setSupabaseSyncStatus] = useState<'disconnected' | 'connecting' | 'connected' | 'error'>('disconnected');
  const [supabaseError, setSupabaseError] = useState('');
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Check URL parameters on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('view') === 'monitor' || params.get('monitor') === 'true') {
      setIsSoloMonitor(true);
    }
  }, []);

  // Sync state between different tabs of the SAME browser origin when doing offline fallback mode
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      const config = getSupabaseConfig();
      if (config.isConfigured) return; // If Supabase is active, Supabase Realtime manages this instead

      if (!e.newValue) return;
      try {
        if (e.key === 'wargaluyu_queue_flow') {
          setQueueItems(JSON.parse(e.newValue));
        } else if (e.key === 'wargaluyu_schedule_flow') {
          setSchedule(JSON.parse(e.newValue));
        } else if (e.key === 'wargaluyu_stock_flow') {
          setStock(JSON.parse(e.newValue));
        } else if (e.key === 'wargaluyu_mute_flow') {
          setIsMuted(JSON.parse(e.newValue));
        }
      } catch (err) {
        console.error("Gagal sinkronisasi data antar tab local:", err);
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  // Real-time synchronization across separate computers using Supabase
  useEffect(() => {
    const config = getSupabaseConfig();
    if (!config.isConfigured) {
      setSupabaseSyncStatus('disconnected');
      setSupabaseError('');

      // Standard Offline Local Storage Initialization
      const cachedQueue = localStorage.getItem('wargaluyu_queue_flow');
      const cachedSchedule = localStorage.getItem('wargaluyu_schedule_flow');
      const cachedStock = localStorage.getItem('wargaluyu_stock_flow');
      const cachedMute = localStorage.getItem('wargaluyu_mute_flow');

      if (cachedQueue) {
        setQueueItems(JSON.parse(cachedQueue));
      } else {
        const initial = getInitialQueueItems();
        setQueueItems(initial);
        localStorage.setItem('wargaluyu_queue_flow', JSON.stringify(initial));
      }

      if (cachedSchedule) {
        setSchedule(JSON.parse(cachedSchedule));
      } else {
        setSchedule(DEFAULT_SCHEDULE);
        localStorage.setItem('wargaluyu_schedule_flow', JSON.stringify(DEFAULT_SCHEDULE));
      }

      if (cachedStock) {
        const parsed = JSON.parse(cachedStock);
        if (parsed.distributedBerasKg === 22700) {
          setStock(DEFAULT_STOCK);
          localStorage.setItem('wargaluyu_stock_flow', JSON.stringify(DEFAULT_STOCK));
        } else {
          setStock(parsed);
        }
      } else {
        setStock(DEFAULT_STOCK);
        localStorage.setItem('wargaluyu_stock_flow', JSON.stringify(DEFAULT_STOCK));
      }

      if (cachedMute) {
        setIsMuted(JSON.parse(cachedMute));
      }
      return;
    }

    setSupabaseSyncStatus('connecting');
    setSupabaseError('');
    let activeChannel: any = null;

    const initSupabase = async () => {
      const client = getSupabaseClient();
      if (!client) {
        setSupabaseSyncStatus('disconnected');
        return;
      }

      try {
        // Retrieve initial states from database
        const results = await Promise.allSettled([
          fetchState('queue_items'),
          fetchState('schedule'),
          fetchState('stock'),
          fetchState('is_muted')
        ]);

        let dbQueue: any = null;
        let dbSchedule: any = null;
        let dbStock: any = null;
        let dbMute: any = null;

        if (results[0].status === 'fulfilled') dbQueue = results[0].value;
        if (results[1].status === 'fulfilled') dbSchedule = results[1].value;
        if (results[2].status === 'fulfilled') dbStock = results[2].value;
        if (results[3].status === 'fulfilled') dbMute = results[3].value;

        // Apply data, default to local values if cloud is empty
        if (dbQueue && Array.isArray(dbQueue)) {
          setQueueItems(dbQueue);
        } else {
          const cached = localStorage.getItem('wargaluyu_queue_flow');
          const finalVal = cached ? JSON.parse(cached) : getInitialQueueItems();
          setQueueItems(finalVal);
          await saveState('queue_items', finalVal).catch(() => {});
        }

        if (dbSchedule) {
          setSchedule(dbSchedule);
        } else {
          const cached = localStorage.getItem('wargaluyu_schedule_flow');
          const finalVal = cached ? JSON.parse(cached) : DEFAULT_SCHEDULE;
          setSchedule(finalVal);
          await saveState('schedule', finalVal).catch(() => {});
        }

        if (dbStock) {
          setStock(dbStock);
        } else {
          const cached = localStorage.getItem('wargaluyu_stock_flow');
          const finalVal = cached ? JSON.parse(cached) : DEFAULT_STOCK;
          setStock(finalVal);
          await saveState('stock', finalVal).catch(() => {});
        }

        if (dbMute !== null) {
          setIsMuted(dbMute);
        } else {
          const cached = localStorage.getItem('wargaluyu_mute_flow');
          const finalVal = cached ? JSON.parse(cached) : false;
          setIsMuted(finalVal);
          await saveState('is_muted', finalVal).catch(() => {});
        }

        setSupabaseSyncStatus('connected');

        // Setup real-time postgres listener with unique channel ID to avoid room reuse conflict
        const channelId = `wargaluyu_realtime_sync_${Math.random().toString(36).substring(7)}`;
        activeChannel = (client
          .channel(channelId) as any)
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'wargaluyu_app_state' },
            (payload: any) => {
              if (payload.new && payload.new.key) {
                const { key, value } = payload.new;
                if (key === 'queue_items') {
                  setQueueItems(value);
                } else if (key === 'schedule') {
                  setSchedule(value);
                } else if (key === 'stock') {
                  setStock(value);
                } else if (key === 'is_muted') {
                  setIsMuted(value);
                }
              }
            }
          )
          .subscribe((status: string) => {
            console.log("Supabase Connection Status:", status);
          });

      } catch (err: any) {
        setSupabaseSyncStatus('error');
        setSupabaseError(err?.message || 'Gagal terhubung ke tabel Supabase. Pastikan tabel wargaluyu_app_state terdaftar.');
        console.error("Gagal memulai penyuntingan Supabase:", err);
      }
    };

    initSupabase();

    // 2-seconds interval fallback polling to bypass strict Realtime restriction limits or network blockers
    const pollInterval = setInterval(async () => {
      const client = getSupabaseClient();
      if (!client) return;

      try {
        const { data, error } = await client
          .from('wargaluyu_app_state')
          .select('key, value');

        if (!error && data) {
          data.forEach((row: any) => {
            if (row.key === 'queue_items') {
              setQueueItems((cur) => JSON.stringify(cur) !== JSON.stringify(row.value) ? row.value : cur);
            } else if (row.key === 'schedule') {
              setSchedule((cur) => JSON.stringify(cur) !== JSON.stringify(row.value) ? row.value : cur);
            } else if (row.key === 'stock') {
              setStock((cur) => JSON.stringify(cur) !== JSON.stringify(row.value) ? row.value : cur);
            } else if (row.key === 'is_muted') {
              setIsMuted((cur) => cur !== row.value ? row.value : cur);
            }
          });
          setSupabaseSyncStatus('connected');
        } else if (error) {
          // If query fails repeatedly, warn user that table probably doesn't exist
          if (error.code === '42P01') {
            setSupabaseSyncStatus('error');
            setSupabaseError('Tabel "wargaluyu_app_state" belum dibuat di proyek Supabase Anda.');
          }
        }
      } catch (e) {
        // Fallback catch
      }
    }, 2500);

    return () => {
      if (activeChannel) {
        getSupabaseClient()?.removeChannel(activeChannel);
      }
      clearInterval(pollInterval);
    };
  }, [refreshTrigger]);

  // Save actions helper (Both to localStorage for offline fallback AND Cloud Supabase if configured)
  const saveQueue = async (items: QueueItem[]) => {
    setQueueItems(items);
    localStorage.setItem('wargaluyu_queue_flow', JSON.stringify(items));
    
    if (getSupabaseConfig().isConfigured) {
      await saveState('queue_items', items).catch((err) => {
        console.warn("Failed syncing queue to Supabase:", err);
      });
    }
  };

  const saveSchedule = async (sched: DistributionSchedule) => {
    setSchedule(sched);
    localStorage.setItem('wargaluyu_schedule_flow', JSON.stringify(sched));

    if (getSupabaseConfig().isConfigured) {
      await saveState('schedule', sched).catch((err) => {
        console.warn("Failed syncing schedule to Supabase:", err);
      });
    }
  };

  const saveStock = async (stk: DistributionStock) => {
    setStock(stk);
    localStorage.setItem('wargaluyu_stock_flow', JSON.stringify(stk));

    if (getSupabaseConfig().isConfigured) {
      await saveState('stock', stk).catch((err) => {
        console.warn("Failed syncing stock to Supabase:", err);
      });
    }
  };

  // Indonesian female vocal queue calling synthesis
  const speakQueueNotification = (ticketCode: string) => {
    if (isMuted || !('speechSynthesis' in window)) return;
    
    // Clear concurrent speech queue to avoid overlap
    window.speechSynthesis.cancel();
    
    const letter = ticketCode.split('-')[0] || 'A';
    const rawNumberPart = ticketCode.split('-')[1] || '1138';
    const numberVal = parseInt(rawNumberPart, 10);
    
    // Spell natural Indonesian announcement format
    const textToSpeak = `Nomor antrean, ${letter}, ${numberVal}. Silakan menuju ke meja verifikasi.`;
    
    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.lang = 'id-ID';
    utterance.rate = 0.82;   // Natural pace
    utterance.pitch = 1.25;  // Slightly elevated pitch to guarantee a clear Indonesian female voice

    // Binding indonesian female voices
    const voices = window.speechSynthesis.getVoices();
    const indonesianFemaleVoice = voices.find(v => 
      v.lang.toLowerCase().includes('id') && 
      (v.name.toLowerCase().includes('female') || 
       v.name.toLowerCase().includes('google') || 
       v.name.toLowerCase().includes('zira') || 
       v.name.toLowerCase().includes('susan'))
    ) || voices.find(v => v.lang.toLowerCase().includes('id'));
    
    if (indonesianFemaleVoice) {
      utterance.voice = indonesianFemaleVoice;
    }
    
    window.speechSynthesis.speak(utterance);
  };

  // Active called ticket in line
  const currentCall = queueItems.find(item => item.status === 'Dipanggil');

  // Automatic Voice Caller (Triggered when active ticket changes, e.g. from another tab/admin desk)
  const [lastSpokenId, setLastSpokenId] = useState<string>('');
  const [lastSpokenTime, setLastSpokenTime] = useState<string>('');

  useEffect(() => {
    if (currentCall && currentCall.calledAt) {
      if (currentCall.id !== lastSpokenId || currentCall.calledAt !== lastSpokenTime) {
        speakQueueNotification(currentCall.ticketNumber);
        setLastSpokenId(currentCall.id);
        setLastSpokenTime(currentCall.calledAt);
      }
    }
  }, [currentCall, lastSpokenId, lastSpokenTime]);

  // Triggered when manual additions or quick additions happen
  const handleAddQueueItem = (manualNumber?: string) => {
    let ticketStr = '';
    
    if (manualNumber) {
      ticketStr = manualNumber;
    } else {
      // Find absolute highest sequential ticket number in current state, defaults to starting from index 1138
      const nums = queueItems.map(item => {
        const match = item.ticketNumber.match(/\d+/);
        return match ? parseInt(match[0], 10) : 0;
      });
      // Safety bounds to cap at 1138
      const maxNumber = Math.max(...nums, 0); 
      const nextNum = maxNumber >= 1138 ? 1 : maxNumber + 1;
      ticketStr = `A-${nextNum}`;
    }

    const newItem: QueueItem = {
      id: `q-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      ticketNumber: ticketStr,
      timestamp: new Date().toISOString(),
      status: 'Antre'
    };

    const updated = [...queueItems, newItem];
    saveQueue(updated);
  };

  // Action update handler for specific queues
  const handleUpdateQueueItemStatus = (id: string, nextStatus: 'Antre' | 'Dipanggil' | 'Selesai' | 'Terlewat') => {
    const originalItem = queueItems.find(item => item.id === id);
    if (!originalItem) return;

    // Build the updated array
    const updated = queueItems.map(item => {
      // If we are calling another item, make sure any other previous 'Dipanggil' gets automatically marked as 'Selesai'
      if (nextStatus === 'Dipanggil' && item.status === 'Dipanggil') {
        return { ...item, status: 'Selesai' as const };
      }
      
      if (item.id === id) {
        return { 
          ...item, 
          status: nextStatus,
          calledAt: nextStatus === 'Dipanggil' ? new Date().toISOString() : item.calledAt
        };
      }
      return item;
    });

    // Auto calculate stock changes when marking 'Selesai' or Reverting 'Batal Selesai'
    let currentDistributedBeras = stock.distributedBerasKg;
    let currentDistributedMinyak = stock.distributedMinyakLiter;

    if (originalItem.status !== 'Selesai' && nextStatus === 'Selesai') {
      currentDistributedBeras += 20;
      currentDistributedMinyak += 4;
    } else if (originalItem.status === 'Selesai' && nextStatus !== 'Selesai') {
      currentDistributedBeras -= 20;
      currentDistributedMinyak -= 4;
    }

    // Keep safe boundaries
    if (currentDistributedBeras < 0) currentDistributedBeras = 0;
    if (currentDistributedBeras > stock.totalBerasKg) currentDistributedBeras = stock.totalBerasKg;
    if (currentDistributedMinyak < 0) currentDistributedMinyak = 0;
    if (currentDistributedMinyak > stock.totalMinyakLiter) currentDistributedMinyak = stock.totalMinyakLiter;

    saveQueue(updated);
    saveStock({
      ...stock,
      distributedBerasKg: currentDistributedBeras,
      distributedMinyakLiter: currentDistributedMinyak
    });

    // Speak automatically if calling has been initiated
    if (nextStatus === 'Dipanggil') {
      speakQueueNotification(originalItem.ticketNumber);
    }
  };

  // Set specific active queue number (Direct Manual Jump 1-1138)
  const handleSetSpecificActiveCall = (rawNumber: string) => {
    const parsedInt = parseInt(rawNumber.replace(/\D/g, ''), 10);
    if (isNaN(parsedInt) || parsedInt < 1 || parsedInt > 1138) {
      alert("Masukkan nomor antrean yang valid antara 1 sampai 1138!");
      return;
    }

    const ticketStr = `A-${parsedInt}`;

    // Mark current active call as Finished
    let nextBeras = stock.distributedBerasKg;
    let nextMinyak = stock.distributedMinyakLiter;
    const previousActive = queueItems.find(item => item.status === 'Dipanggil');

    let updated = queueItems.map(item => {
      if (item.status === 'Dipanggil') {
        return { ...item, status: 'Selesai' as const };
      }
      return item;
    });

    // Check if the typed ticket already exists in database
    const matchIdx = updated.findIndex(item => item.ticketNumber === ticketStr);

    if (matchIdx !== -1) {
      // Re-use existing ticket to prevent duplicate nomor
      updated[matchIdx] = {
        ...updated[matchIdx],
        status: 'Dipanggil',
        calledAt: new Date().toISOString()
      };
    } else {
      // Create new ticket and insert
      const newItem: QueueItem = {
        id: `q-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        ticketNumber: ticketStr,
        timestamp: new Date().toISOString(),
        status: 'Dipanggil',
        calledAt: new Date().toISOString()
      };
      updated.push(newItem);
    }

    // Increment packages if a previous one completed and we jumped
    if (previousActive) {
      nextBeras += 20;
      nextMinyak += 4;
    }

    if (nextBeras > stock.totalBerasKg) nextBeras = stock.totalBerasKg;
    if (nextMinyak > stock.totalMinyakLiter) nextMinyak = stock.totalMinyakLiter;

    saveQueue(updated);
    saveStock({
      ...stock,
      distributedBerasKg: nextBeras,
      distributedMinyakLiter: nextMinyak
    });

    speakQueueNotification(ticketStr);
  };

  // Delete specific ticket number
  const handleDeleteQueueItem = (id: string) => {
    const targetItem = queueItems.find(item => item.id === id);
    if (!targetItem) return;

    let currentDistributedBeras = stock.distributedBerasKg;
    let currentDistributedMinyak = stock.distributedMinyakLiter;

    if (targetItem.status === 'Selesai') {
      currentDistributedBeras -= 20;
      currentDistributedMinyak -= 4;
    }

    if (currentDistributedBeras < 0) currentDistributedBeras = 0;
    if (currentDistributedMinyak < 0) currentDistributedMinyak = 0;

    const filtered = queueItems.filter(item => item.id !== id);
    saveQueue(filtered);
    saveStock({
      ...stock,
      distributedBerasKg: currentDistributedBeras,
      distributedMinyakLiter: currentDistributedMinyak
    });
  };

  // Operator triggers sequential call-next
  const handleCallNext = () => {
    const currentActive = queueItems.find(item => item.status === 'Dipanggil');
    let nextBeras = stock.distributedBerasKg;
    let nextMinyak = stock.distributedMinyakLiter;

    let updated = queueItems.map(item => 
      item.status === 'Dipanggil' ? { ...item, status: 'Selesai' as const } : item
    );

    // Find first waiting queue item
    const nextUpIdx = updated.findIndex(item => item.status === 'Antre');
    if (nextUpIdx !== -1) {
      updated[nextUpIdx] = {
        ...updated[nextUpIdx],
        status: 'Dipanggil',
        calledAt: new Date().toISOString()
      };
      
      // Since previous active is marked Selesai, account it in
      if (currentActive) {
        nextBeras += 20;
        nextMinyak += 4;
      }

      if (nextBeras > stock.totalBerasKg) nextBeras = stock.totalBerasKg;
      if (nextMinyak > stock.totalMinyakLiter) nextMinyak = stock.totalMinyakLiter;

      saveQueue(updated);
      saveStock({
        ...stock,
        distributedBerasKg: nextBeras,
        distributedMinyakLiter: nextMinyak
      });
      
      speakQueueNotification(updated[nextUpIdx].ticketNumber);
    } else {
      if (currentActive) {
        nextBeras += 20;
        nextMinyak += 4;
      }
      if (nextBeras > stock.totalBerasKg) nextBeras = stock.totalBerasKg;
      if (nextMinyak > stock.totalMinyakLiter) nextMinyak = stock.totalMinyakLiter;

      saveQueue(updated);
      saveStock({
        ...stock,
        distributedBerasKg: nextBeras,
        distributedMinyakLiter: nextMinyak
      });
    }
  };

  // Play audio announcer for active call again
  const handleRepeatCall = async () => {
    if (currentCall) {
      // Locally speak
      speakQueueNotification(currentCall.ticketNumber);
      
      // Update calledAt in state and Supabase so other browsers (like Laptop monitor) speak as well
      const updated = queueItems.map(item => {
        if (item.id === currentCall.id) {
          return {
            ...item,
            calledAt: new Date().toISOString()
          };
        }
        return item;
      });
      await saveQueue(updated);
    }
  };

  // Mark active caller finished
  const handleMarkDone = () => {
    if (currentCall) {
      handleUpdateQueueItemStatus(currentCall.id, 'Selesai');
    }
  };

  // Toggle audio alerts
  const handleToggleMute = async () => {
    const nextVal = !isMuted;
    setIsMuted(nextVal);
    localStorage.setItem('wargaluyu_mute_flow', JSON.stringify(nextVal));

    if (getSupabaseConfig().isConfigured) {
      await saveState('is_muted', nextVal).catch((err) => {
        console.warn("Failed syncing muted state to Supabase:", err);
      });
    }
  };

  // Submit Operator PIN
  const handleVerifyPin = (e: React.FormEvent) => {
    e.preventDefault();
    // Passcode: 1234
    if (pinInput === '1234' || pinInput.trim() === '') {
      setActiveTab('admin');
      setShowPinModal(false);
      setPinInput('');
    } else {
      setPinError('PIN salah! Silakan coba lagi (Default PIN: 1234 atau kosongkan)');
    }
  };

  // Factory hard reset
  const handleResetSystem = async () => {
    localStorage.removeItem('wargaluyu_queue_flow');
    localStorage.removeItem('wargaluyu_schedule_flow');
    localStorage.removeItem('wargaluyu_stock_flow');
    localStorage.removeItem('wargaluyu_mute_flow');

    const freshQueue = getInitialQueueItems();
    setQueueItems(freshQueue);
    setSchedule(DEFAULT_SCHEDULE);
    setStock(DEFAULT_STOCK);
    setIsMuted(false);

    localStorage.setItem('wargaluyu_queue_flow', JSON.stringify(freshQueue));
    localStorage.setItem('wargaluyu_schedule_flow', JSON.stringify(DEFAULT_SCHEDULE));
    localStorage.setItem('wargaluyu_stock_flow', JSON.stringify(DEFAULT_STOCK));

    if (getSupabaseConfig().isConfigured) {
      setSupabaseSyncStatus('connecting');
      try {
        await Promise.allSettled([
          saveState('queue_items', freshQueue),
          saveState('schedule', DEFAULT_SCHEDULE),
          saveState('stock', DEFAULT_STOCK),
          saveState('is_muted', false)
        ]);
        setSupabaseSyncStatus('connected');
      } catch (err) {
        setSupabaseSyncStatus('error');
      }
    }
  };

  // Render Solo Fullscreen TV Monitor Lounge
  if (isSoloMonitor) {
    return (
      <div className="min-h-screen bg-slate-900/95 flex flex-col justify-between p-4 md:p-8 relative overflow-hidden select-none">
        
        {/* Fullscreen TV Monitor Header banner */}
        <div className="bg-slate-800/90 backdrop-blur-md px-6 py-4 rounded-3xl border border-slate-700/50 flex flex-col sm:flex-row justify-between items-center gap-4 z-20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-tr from-blue-700 to-blue-500 rounded-2xl flex items-center justify-center text-white shadow-md text-amber-300">
              <Landmark className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <p className="text-[9px] uppercase tracking-widest font-black text-blue-400 font-mono">MODE TV MONITOR UTAMA DESA WARGALUYU</p>
              <h2 className="text-sm font-black text-white">Layar Informasi Antrean & Pengambilan Bansos</h2>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                if (!document.fullscreenElement) {
                  document.documentElement.requestFullscreen().catch((err) => {
                    console.error("Gagal fullscreen:", err);
                  });
                } else {
                  document.exitFullscreen();
                }
              }}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-750 text-white text-xs font-black rounded-xl cursor-pointer transition-all shadow-lg shadow-blue-900/35 flex items-center gap-2"
            >
              <Monitor className="w-4 h-4 text-white" />
              <span>Layar TV Penuh (Fullscreen F11)</span>
            </button>
            <button
              onClick={() => {
                window.location.search = '';
              }}
              className="px-3 py-2 bg-slate-700 hover:bg-slate-650 text-slate-200 text-xs font-bold rounded-xl cursor-pointer transition-colors"
            >
              Kembalikan Ke Mode Normal
            </button>
          </div>
        </div>

        {/* Display the main Queue Monitor Component */}
        <div className="flex-1 my-6 flex flex-col justify-center max-w-7xl w-full mx-auto">
          <QueueMonitor
            currentCall={currentCall}
            queueItems={queueItems}
            speakQueueNotification={speakQueueNotification}
            isMuted={isMuted}
            onToggleMute={handleToggleMute}
          />
        </div>

        {/* Small Ambient Help Banner */}
        <div className="text-center text-[10px] font-mono text-slate-500 tracking-wider">
          SISTEM ANTRIAN DIGITAL DESA WARGALUYU • REAL-TIME MENGGUNAKAN DUAL VIEW STORAGE SYNC • TEKAN F11 UNTUK PRESENTASI LAYAR PENUH
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      
      {/* Civil Service Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-4 flex items-center justify-between gap-4">
          
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#0A3D91] rounded-xl flex items-center justify-center text-white shadow-md shadow-blue-900/10">
              <Landmark className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-[9px] font-extrabold text-[#0A3D91] uppercase tracking-widest bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                  PEMERINTAH KABUPATEN BANDUNG • KECAMATAN ARJASARI
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              </div>
              <h1 className="text-sm font-extrabold text-slate-800 tracking-tight leading-none mt-1">
                Karcis Pengambilan Bansos • Desa Wargaluyu
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Split Screen TV Monitor Tool Trigger */}
            <button
              onClick={() => {
                window.open(window.location.origin + window.location.pathname + '?view=monitor', '_blank');
              }}
              className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-black rounded-lg transition-colors border border-blue-250 cursor-pointer"
              title="Buka Layar Monitor TV di Tab/Monitor Kedua (Dual Screen Setup)"
            >
              <Monitor className="w-4 h-4 text-blue-700" />
              <span>Buka TV Monitor (Tab Baru) 📺</span>
            </button>

            {/* If looking at admin console, display a prominent toggle-back safe mechanism */}
            {activeTab === 'admin' && (
              <button
                id="header-kunci-panel"
                onClick={() => setActiveTab('monitor')}
                className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl transition-all shadow-md"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Selesai & Kunci Panel</span>
              </button>
            )}
          </div>
        </div>

        {/* Informative top operator banner ONLY when admin workspace is active */}
        {activeTab === 'admin' && (
          <div className="bg-amber-500 text-white text-[10px] font-extrabold text-center py-1.5 uppercase tracking-widest flex items-center justify-center gap-1">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>KONSOL ADMIN OPERATOR WARGALUYU AKTIF • Amankan Layar Ini Sebelum Menghadap Warga</span>
          </div>
        )}
      </header>

      {/* Screen Interactive viewports */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 md:px-6 py-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2 }}
            className="w-full"
          >
            {activeTab === 'monitor' && (
              <QueueMonitor
                currentCall={currentCall}
                queueItems={queueItems}
                speakQueueNotification={speakQueueNotification}
                isMuted={isMuted}
                onToggleMute={handleToggleMute}
              />
            )}

            {activeTab === 'admin' && (
              <div className="space-y-6">
                <SupabaseSyncPanel
                  onConfigChanged={() => setRefreshTrigger(prev => prev + 1)}
                  syncStatus={supabaseSyncStatus}
                  errorMessage={supabaseError}
                />

                <AdminPanel
                  currentCall={currentCall}
                  queueItems={queueItems}
                  schedule={schedule}
                  stock={stock}
                  onUpdateSchedule={saveSchedule}
                  onUpdateStock={saveStock}
                  onCallNext={handleCallNext}
                  onRepeatCall={handleRepeatCall}
                  onMarkDone={handleMarkDone}
                  onAddQueueItem={handleAddQueueItem}
                  onUpdateQueueItemStatus={handleUpdateQueueItemStatus}
                  onDeleteQueueItem={handleDeleteQueueItem}
                  onResetSystem={handleResetSystem}
                  onSetSpecificActiveCall={handleSetSpecificActiveCall}
                />
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Local Regency footer banner with secret admin link trigger */}
      <footer className="bg-white border-t border-slate-200 py-6 text-[11px] text-slate-400 font-medium">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-emerald-600 animate-pulse" />
            <span>Penyaluran Paket 20 Kg Beras & 4 Liter Minyak Goreng • Desa Wargaluyu</span>
          </div>

          <div className="flex items-center justify-end gap-3 w-full sm:w-auto">
            <div className="flex items-center gap-1 text-[#0A3D91] font-bold">
              <Radio className="w-3.5 h-3.5 text-amber-500" />
              <span>Sistem Karcis Pintar Desa Wargaluyu Kabupaten Bandung © 2026</span>
            </div>

            {/* Hidden admin switch trigger (Operator Area) */}
            <button
              id="subtle-lock-operator"
              onClick={() => {
                if (activeTab === 'admin') {
                  setActiveTab('monitor');
                } else {
                  setShowPinModal(true);
                  setPinInput('');
                  setPinError('');
                }
              }}
              className="flex items-center gap-1 px-2.5 py-1 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-slate-400 hover:text-slate-600 transition-colors"
              title="Akses Konsol Petugas (Tersembunyi)"
            >
              {activeTab === 'admin' ? (
                <Unlock className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <Lock className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>
      </footer>

      {/* ADMIN PIN CODE ENTRANCE MODAL DIALOG */}
      <AnimatePresence>
        {showPinModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl p-6 max-w-sm w-full border border-slate-100 shadow-2xl relative"
            >
              <button
                id="close-pin-modal"
                onClick={() => setShowPinModal(false)}
                className="absolute right-4 top-4 p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="text-center space-y-2 mb-6">
                <div className="w-12 h-12 bg-[#0A3D91]/10 text-[#0A3D91] rounded-2xl flex items-center justify-center mx-auto">
                  <LockKeyhole className="w-5 h-5" />
                </div>
                <h3 className="text-slate-800 font-extrabold text-base">Konsol Keamanan Operator</h3>
                <p className="text-slate-400 text-xs leading-relaxed">
                  Masukkan PIN Layanan Desa untuk mengakses Panel Kontrol Loket.
                </p>
                <p className="text-[10px] bg-slate-100 inline-block px-2.5 py-0.5 rounded text-slate-500 font-bold">
                  PIN Default: <span className="font-mono text-blue-700 font-extrabold">1234</span> atau klik Masuk langsung
                </p>
              </div>

              <form onSubmit={handleVerifyPin} className="space-y-4">
                <div className="space-y-1">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">PIN Operator</label>
                  <div className="relative">
                    <input
                      type={showPinChar ? "text" : "password"}
                      value={pinInput}
                      onChange={(e) => setPinInput(e.target.value)}
                      placeholder="••••"
                      maxLength={8}
                      className="w-full text-center tracking-widest text-lg font-black font-mono py-2.5 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:border-blue-700 focus:bg-white text-slate-800"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => setShowPinChar(!showPinChar)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-450 hover:text-slate-600"
                    >
                      {showPinChar ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {pinError && (
                  <p className="text-red-600 text-[10px] font-bold text-center bg-red-50 border border-red-100 p-2 rounded-xl">
                    {pinError}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowPinModal(false)}
                    className="py-2.5 bg-slate-50 hover:bg-slate-100 font-bold text-xs text-slate-500 rounded-2xl border border-slate-200 cursor-pointer transition-colors"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="py-2.5 bg-[#0A3D91] hover:bg-blue-800 text-white font-extrabold text-xs rounded-2xl shadow-lg shadow-blue-900/15 cursor-pointer transition-all"
                  >
                    Masuk Ke Panel
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
