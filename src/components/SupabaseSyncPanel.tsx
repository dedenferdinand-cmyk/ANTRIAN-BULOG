import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Database, Wifi, WifiOff, Link2, Link2Off, 
  Copy, Check, FileCode, AlertCircle, RefreshCcw, HelpCircle, HardDriveDownload,
  Github, ExternalLink, HelpCircle as HelpIcon, Radio, Terminal
} from 'lucide-react';
import { 
  getSupabaseConfig, 
  TABLE_NAME,
  getSupabaseClient,
  pushAllLocalToSupabase
} from '../supabaseClient';

interface SupabaseSyncPanelProps {
  onConfigChanged: () => void;
  syncStatus: 'disconnected' | 'connecting' | 'connected' | 'error';
  errorMessage?: string;
}

export default function SupabaseSyncPanel({
  onConfigChanged,
  syncStatus,
  errorMessage
}: SupabaseSyncPanelProps) {
  const [config, setConfig] = useState(getSupabaseConfig());
  const [copied, setCopied] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncSuccess, setSyncSuccess] = useState(false);

  // Sync state whenever parent config changes
  useEffect(() => {
    setConfig(getSupabaseConfig());
  }, [syncStatus]);

  const handleSyncLocalToCloud = async () => {
    setIsSyncing(true);
    setSyncSuccess(false);
    try {
      await pushAllLocalToSupabase();
      setSyncSuccess(true);
      setTimeout(() => setSyncSuccess(false), 3000);
    } catch (err) {
      alert("Gagal mengunggah data lokal. Pastikan tabel di Supabase sudah dibuat!");
    } finally {
      setIsSyncing(false);
    }
  };

  const sqlCode = `-- 1. Buat tabel penyimpanan status antrean
CREATE TABLE IF NOT EXISTS ${TABLE_NAME} (
  key TEXT PRIMARY KEY,
  value JSONB,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Matikan Row Level Security (RLS) agar bebas dibaca/ditulis dari komputer mana saja
ALTER TABLE ${TABLE_NAME} DISABLE ROW LEVEL SECURITY;

-- 3. Aktifkan fitur Realtime (Penting untuk sinkronisasi antar layar komputer)
ALTER TABLE ${TABLE_NAME} REPLICA IDENTITY FULL;
-- Pastikan tabel masuk ke publikasi realtime Supabase Anda:
ALTER PUBLICATION supabase_realtime ADD TABLE ${TABLE_NAME};`;

  const handleCopySql = () => {
    navigator.clipboard.writeText(sqlCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-slate-50/50 rounded-2xl p-6 border border-slate-200 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-200 pb-4 gap-2">
        <div>
          <span className="text-[10px] uppercase font-mono tracking-wider font-bold text-slate-400 block">KONEKTIVITAS TERMIGRASI</span>
          <h3 className="font-extrabold text-[#0A3D91] text-sm flex items-center gap-2">
            <Database className="w-4 h-4 text-[#0A3D91]" />
            Status Cloud Database (Supabase)
          </h3>
        </div>

        {/* Status Indicators */}
        <div className="flex items-center gap-2">
          {syncStatus === 'connected' ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-full text-[10px] font-black tracking-wider uppercase">
              <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
              Realtime Terhubung
            </span>
          ) : syncStatus === 'connecting' ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 border border-blue-200 text-blue-800 rounded-full text-[10px] font-black tracking-wider uppercase animate-pulse">
              <RefreshCcw className="w-3 h-3 animate-spin text-blue-500" />
              Menghubungkan...
            </span>
          ) : syncStatus === 'error' ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-full text-[10px] font-black tracking-wider uppercase">
              <AlertCircle className="w-3 h-3 text-rose-500" />
              Tabel Belum Siap / Error
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 border border-slate-300 text-slate-600 rounded-full text-[10px] font-black tracking-wider uppercase">
              <WifiOff className="w-3 h-3 text-slate-400" />
              Menggunakan Penyimpanan Lokal
            </span>
          )}
        </div>
      </div>

      {/* Connection Info */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Connection & Netlify Guide */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4 shadow-sm">
            <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Radio className="w-4 h-4 text-blue-700" />
              Metode Koneksi Otomatis
            </h4>
            
            <p className="text-xs text-slate-600 leading-relaxed">
              Formulir input manual telah dihapus agar sistem terhubung secara <strong>global dan aman</strong>. Anda cukup menyematkan <strong>Environment Variables (Variabel Lingkungan)</strong> di Netlify atau hosting Anda. Dengan begitu, seluruh komputer operator maupun TV Monitor yang mengakses url tersebut akan langsung tersambung otomatis secara real-time.
            </p>

            {config.isConfigured ? (
              <div className="bg-emerald-50/55 p-3 rounded-lg border border-emerald-100 text-xs text-emerald-900 space-y-1">
                <p className="font-extrabold text-[10px] text-emerald-800 uppercase tracking-widest flex items-center gap-1">
                  <Check className="w-3 h-3 text-emerald-600" /> Env Terdeteksi
                </p>
                <p className="text-slate-600 font-mono text-[10px] truncate">URL: {config.url}</p>
                <button
                  onClick={handleSyncLocalToCloud}
                  disabled={isSyncing}
                  className="mt-2 flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg cursor-pointer transition-colors text-[10px] shadow-sm disabled:opacity-50"
                >
                  {isSyncing ? (
                    <RefreshCcw className="w-3 h-3 animate-spin text-white" />
                  ) : syncSuccess ? (
                    <Check className="w-3 h-3 text-white" />
                  ) : (
                    <HardDriveDownload className="w-3 h-3 text-white" />
                  )}
                  <span>{syncSuccess ? "Data Berhasil Dikirim!" : "Unggah Data Lokal ke Database Cloud"}</span>
                </button>
              </div>
            ) : (
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs text-slate-500">
                <span className="font-black text-slate-700 text-[10px] uppercase tracking-wider block mb-1">Status Variabel Lingkungan Lokal:</span>
                Belum terdeteksi di lingkungan pengembangan ini. Aplikasi saat ini menggunakan <strong>Penyimpanan Browser (Local Storage)</strong>.
              </div>
            )}

            {errorMessage && (
              <div className="bg-red-50 border border-red-100 p-3 rounded-lg flex gap-2 items-start text-red-800 text-xs text-left">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-extrabold uppercase tracking-wide text-[10px] text-red-700">Database Berdiri Tapi Error</p>
                  <p className="mt-0.5 leading-relaxed font-semibold">{errorMessage}</p>
                </div>
              </div>
            )}
          </div>

          {/* Setup Credentials Guide */}
          <div className="bg-white p-5 rounded-xl border border-slate-100 space-y-3 shadow-sm">
            <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Terminal className="w-4 h-4 text-slate-600" />
              Pasang Variabel di Netlify
            </h4>
            <p className="text-xs text-slate-600 leading-normal">
              Saat melakukan import dari GitHub ke Netlify, buka tab <strong>Site Configuration &gt; Environment Variables</strong> lalu tambahkan 2 variabel berikut:
            </p>
            <div className="space-y-2 bg-slate-900 text-emerald-400 p-3 rounded-lg font-mono text-[10.5px]">
              <div>
                <span className="text-slate-400">Key:</span> VITE_SUPABASE_URL
                <br />
                <span className="text-slate-400">Value:</span> <span className="text-amber-300">https://xxxx.supabase.co</span>
              </div>
              <div className="border-t border-slate-800 pt-1.5">
                <span className="text-slate-400 font-bold">Key:</span> VITE_SUPABASE_ANON_KEY
                <br />
                <span className="text-slate-400">Value:</span> <span className="text-amber-300">eyJhbGciOiJIUzI1NiIsInR5c...</span>
              </div>
            </div>
          </div>
        </div>

        {/* Database Migration Setup Instructions */}
        <div className="lg:col-span-5 space-y-4 bg-slate-900 text-slate-200 p-5 rounded-xl border border-slate-850">
          <div className="flex justify-between items-center pb-2 border-b border-slate-800">
            <h4 className="text-[10px] font-black text-amber-400 uppercase tracking-widest flex items-center gap-1.5">
              <FileCode className="w-3.5 h-3.5 text-amber-400" />
              SQL Editor Setup (Supabase)
            </h4>
            <button
              onClick={handleCopySql}
              className="flex items-center gap-1 text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold px-2.5 py-1 rounded cursor-pointer transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-3 h-3 text-emerald-400" />
                  <span>Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>Salin SQL</span>
                </>
              )}
            </button>
          </div>

          <p className="text-[10px] text-slate-400 leading-relaxed">
            Agar database Supabase Anda mengenali penyimpanan antrean, masuk ke dashboard Supabase Anda, cari tab <strong>SQL Editor</strong>, klik <strong>New Query</strong>, tempel kode berikut dan klik <strong>Run</strong>:
          </p>

          <pre className="text-[8px] font-mono leading-relaxed bg-black/50 p-3 rounded border border-slate-800 overflow-x-auto text-emerald-400 whitespace-pre">
            {sqlCode}
          </pre>

          <div className="flex gap-1.5 items-start text-[9.5px] text-slate-400 leading-normal border-t border-slate-800 pt-3">
            <HelpIcon className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
            <p>
              Perintah ke-2 (ALTER PUBLICATION) sangat penting agar fitur Realtime diaktifkan, sehingga layar TV Monitor berganti nomor antrian secara instan saat operator memanggil antrean dari komputer lain!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}


