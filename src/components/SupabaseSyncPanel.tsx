import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Database, Wifi, WifiOff, Link2, Link2Off, 
  Copy, Check, FileCode, AlertCircle, RefreshCcw, HelpCircle, HardDriveDownload
} from 'lucide-react';
import { 
  getSupabaseConfig, 
  LOCAL_SUPABASE_URL_KEY, 
  LOCAL_SUPABASE_KEY_KEY,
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
  const [urlInput, setUrlInput] = useState(config.url);
  const [keyInput, setKeyInput] = useState(config.anonKey);
  const [copied, setCopied] = useState(false);
  const [showSql, setShowSql] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncSuccess, setSyncSuccess] = useState(false);

  // Sync state whenever parent config changes
  useEffect(() => {
    const fresh = getSupabaseConfig();
    setConfig(fresh);
    setUrlInput(fresh.url);
    setKeyInput(fresh.anonKey);
  }, [syncStatus]);

  const handleConnect = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUrl = urlInput.trim();
    const cleanKey = keyInput.trim();

    if (!cleanUrl || !cleanKey) {
      alert("Mohon masukkan Supabase URL dan Anon Key yang valid!");
      return;
    }

    localStorage.setItem(LOCAL_SUPABASE_URL_KEY, cleanUrl);
    localStorage.setItem(LOCAL_SUPABASE_KEY_KEY, cleanKey);
    onConfigChanged();
  };

  const handleDisconnect = () => {
    if (confirm("Apakah Anda yakin ingin memutuskan sinkronisasi Supabase?\nSistem akan kembali menggunakan penyimpanan internal browser (Lokal).")) {
      localStorage.removeItem(LOCAL_SUPABASE_URL_KEY);
      localStorage.removeItem(LOCAL_SUPABASE_KEY_KEY);
      setUrlInput('');
      setKeyInput('');
      onConfigChanged();
    }
  };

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

-- 2. Aktifkan fitur Realtime (Penting untuk sinkronisasi antar layar komputer)
ALTER TABLE ${TABLE_NAME} REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE ${TABLE_NAME};`;

  const handleCopySql = () => {
    navigator.clipboard.writeText(sqlCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-5">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-100 pb-3 gap-2">
        <div>
          <span className="text-[10px] uppercase font-mono tracking-wider font-bold text-slate-400 block">KONEKTIVITAS AWAL</span>
          <h3 className="font-extrabold text-[#0A3D91] text-sm flex items-center gap-2">
            <Database className="w-4 h-4 text-[#0A3D91]" />
            Sinkronisasi Database Supabase (Multi Komputer / Layar TV)
          </h3>
        </div>

        {/* Status Indicators */}
        <div className="flex items-center gap-2">
          {syncStatus === 'connected' ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-full text-[10px] font-black tracking-wider uppercase">
              <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
              Realtime Terhubung
            </span>
          ) : syncStatus === 'connecting' ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-50 border border-blue-200 text-blue-800 rounded-full text-[10px] font-black tracking-wider uppercase animate-pulse">
              <RefreshCcw className="w-3 h-3 animate-spin text-blue-500" />
              Menghubungkan...
            </span>
          ) : syncStatus === 'error' ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-rose-50 border border-rose-200 text-rose-800 rounded-full text-[10px] font-black tracking-wider uppercase">
              <AlertCircle className="w-3 h-3 text-rose-500" />
              Tabel Belum Siap / Error
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-50 border border-slate-200 text-slate-500 rounded-full text-[10px] font-black tracking-wider uppercase">
              <span className="w-2 h-2 bg-slate-400 rounded-full"></span>
              Lokal (Offline)
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Settings */}
        <div className="lg:col-span-7 space-y-4">
          <p className="text-xs text-slate-500 leading-relaxed">
            Untuk menyajikan visualisasi antrean di monitor TV dan admin menggunakan <strong>komputer / tablet yang berbeda secara sinkron</strong>, Anda memerlukan Supabase database.
          </p>

          {!config.isConfigured ? (
            <form onSubmit={handleConnect} className="space-y-3 bg-slate-50/50 p-4 rounded-xl border border-slate-100">
              <div className="space-y-1">
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest">Supabase Project URL</label>
                <input
                  type="url"
                  placeholder="https://your-project.supabase.co"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  className="w-full text-xs font-mono px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700 text-slate-800"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest">Supabase Anon key (API Key Public)</label>
                <input
                  type="password"
                  placeholder="eyJhbGciOiJIUzI1NiIsIn..."
                  value={keyInput}
                  onChange={(e) => setKeyInput(e.target.value)}
                  className="w-full text-xs font-mono px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700 text-slate-800"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full flex items-center justify-center gap-2 py-2 px-4 bg-blue-700 hover:bg-blue-800 text-white rounded-lg text-xs font-black cursor-pointer transition-colors"
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>HUBUNGKAN KE SUPABASE</span>
              </button>
            </form>
          ) : (
            <div className="space-y-4 bg-slate-50/80 p-4 rounded-xl border border-slate-200">
              <div className="space-y-2 text-xs">
                <div className="flex justify-between border-b border-slate-200 pb-1.5">
                  <span className="text-slate-400 font-bold">DATABASE URL:</span>
                  <span className="font-mono text-slate-700 font-semibold truncate max-w-[240px]">{config.url}</span>
                </div>
                <div className="flex justify-between pb-0.5">
                  <span className="text-slate-400 font-bold">LOKASI SINKRON:</span>
                  <span className="font-mono text-blue-800 font-extrabold">{TABLE_NAME}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleSyncLocalToCloud}
                  disabled={isSyncing}
                  className="flex items-center justify-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-black rounded-lg cursor-pointer transition-colors shadow-sm"
                  title="Upload all current local data so Supabase has it"
                >
                  {isSyncing ? (
                    <RefreshCcw className="w-3.5 h-3.5 animate-spin" />
                  ) : syncSuccess ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <HardDriveDownload className="w-3.5 h-3.5 text-emerald-200" />
                  )}
                  <span>{syncSuccess ? "Berhasil Diunggah!" : "Unggah Data Lokal Ke Cloud"}</span>
                </button>

                <button
                  type="button"
                  onClick={handleDisconnect}
                  className="flex items-center justify-center gap-1.5 px-3 py-2 bg-white border border-rose-200 hover:bg-rose-50 text-rose-600 text-xs font-bold rounded-lg cursor-pointer transition-colors"
                >
                  <Link2Off className="w-3.5 h-3.5 text-rose-500" />
                  <span>Putuskan Koneksi</span>
                </button>
              </div>
            </div>
          )}

          {errorMessage && (
            <div className="bg-rose-50 border border-rose-100 p-3 rounded-lg flex gap-2 items-start text-rose-800 text-xs text-left">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-extrabold uppercase tracking-wide text-[10px] text-rose-700">Hubungan Bermasalah</p>
                <p className="mt-0.5 leading-relaxed">{errorMessage}</p>
                <p className="mt-1.5 font-semibold text-slate-600">Pastikan Anda telah menjalankan instrumen SQL di panel samping kanan Supabase untuk memprogram tabel ini.</p>
              </div>
            </div>
          )}
        </div>

        {/* Database Migration Setup Instructions */}
        <div className="lg:col-span-5 space-y-3 bg-slate-900 text-slate-200 p-4 rounded-xl border border-slate-800">
          <div className="flex justify-between items-center pb-2 border-b border-slate-800">
            <h4 className="text-[10px] font-black text-amber-400 uppercase tracking-widest flex items-center gap-1.5">
              <FileCode className="w-3.5 h-3.5 text-amber-400" />
              SQL Editor Setup (Supabase)
            </h4>
            <button
              onClick={handleCopySql}
              className="flex items-center gap-1 text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold px-2.5 py-1 rounded cursor-pointer transition-colors"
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

          <p className="text-[10px] text-slate-400 leading-normal">
            Buka tab <strong>SQL Editor</strong> di dashboard Supabase proyek Anda, tempel kode di bawah ini, lalu klik <strong>Run</strong>:
          </p>

          <pre className="text-[8.5px] font-mono leading-relaxed bg-black/45 p-3 rounded border border-slate-850 overflow-x-auto text-emerald-400/90 whitespace-pre">
            {sqlCode}
          </pre>

          <div className="flex gap-1.5 items-start text-[9.5px] text-slate-400 leading-normal">
            <HelpCircle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
            <p>
              Realtime sangat penting agar Perangkat TV Monitor mendeteksi klik "Panggil" dari Komputer Operator secara instan tanpa perlu reload.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
