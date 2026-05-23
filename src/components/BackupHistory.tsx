import React, { useState, useEffect } from 'react';
import { Database, HardDrive, ShieldCheck, Clock, Download, ChevronRight, Server } from 'lucide-react';
import { motion } from 'motion/react';
import { api } from '../services/api';
import { Backup } from '../types';
import { formatSafeDate } from '../lib/utils';
import { cn } from '../lib/utils';

export default function BackupHistory() {
  const [backups, setBackups] = useState<Backup[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchBackups = async () => {
      try {
        const data = await api.getBackups();
        setBackups(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchBackups();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-2xl font-bold text-slate-900 tracking-tight">MySQL Backup Registry</h3>
          <p className="text-sm text-slate-500">Automated "Cron Job" snapshots for ESAA system recovery.</p>
        </div>
        <div className="flex items-center gap-2 bg-emerald-50 text-emerald-700 px-4 py-2 rounded-xl border border-emerald-100">
          <ShieldCheck className="w-4 h-4" />
          <span className="text-xs font-black uppercase tracking-widest">Active Protection</span>
        </div>
      </div>

      <div className="bg-slate-900 rounded-3xl p-8 text-white relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-blue-500/20 rounded-xl flex items-center justify-center">
              <Server className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <h4 className="font-bold text-lg">Auto-Snapshot Service</h4>
              <p className="text-slate-400 text-xs">Daily full database export (mysqldump)</p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
            <div className="bg-white/5 backdrop-blur-sm p-4 rounded-2xl border border-white/10">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Backup Frequency</p>
              <p className="text-sm font-bold">Every 24 Hours</p>
            </div>
            <div className="bg-white/5 backdrop-blur-sm p-4 rounded-2xl border border-white/10">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Retention Policy</p>
              <p className="text-sm font-bold">10 Rolling Snapshots</p>
            </div>
            <div className="bg-white/5 backdrop-blur-sm p-4 rounded-2xl border border-white/10">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Last Job Status</p>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                <p className="text-sm font-bold">Operational</p>
              </div>
            </div>
          </div>
        </div>
        <Database className="absolute -right-8 -bottom-8 w-64 h-64 text-white/5 -rotate-12" />
      </div>

      <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-slate-400 text-[10px] font-black uppercase tracking-widest bg-slate-50/50">
                <th className="px-6 py-4">Snapshot Name</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Size</th>
                <th className="px-6 py-4">Execution Time</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {backups.map((backup) => (
                <tr key={backup.id} className="hover:bg-slate-50 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-slate-100 rounded-lg group-hover:bg-blue-100 transition-colors">
                        <HardDrive className="w-4 h-4 text-slate-400 group-hover:text-blue-500" />
                      </div>
                      <span className="text-sm font-bold text-slate-900">{backup.fileName}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider",
                      backup.status === 'SUCCESS' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                    )}>
                      {backup.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm font-medium text-slate-600">
                    {backup.size}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 text-slate-400">
                      <Clock className="w-3.5 h-3.5" />
                      <span className="text-xs font-bold">{formatSafeDate(backup.timestamp, 'MMM d, HH:mm:ss')}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button className="p-2 text-slate-400 hover:text-blue-600 transition-colors">
                      <Download className="w-5 h-5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          
          {backups.length === 0 && !isLoading && (
            <div className="p-12 text-center">
              <Database className="w-12 h-12 text-slate-200 mx-auto mb-4" />
              <p className="text-slate-500 font-medium">Waiting for first automated job execution...</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
