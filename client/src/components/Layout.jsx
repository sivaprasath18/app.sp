import React, { useEffect, useState } from 'react';
import { X, Info, CheckCircle2, AlertTriangle } from 'lucide-react';
import Navbar from './Navbar';
import Footer from './Footer';
import { apiFetch } from '../api/client';

export default function Layout({ children }) {
  const [announcement, setAnnouncement] = useState(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    apiFetch('/api/content/announcements')
      .then((d) => {
        if (d.announcements && d.announcements.length > 0) {
          setAnnouncement(d.announcements[0]);
        }
      })
      .catch(() => {});
  }, []);

  const barColors = {
    info: 'bg-navy-800 text-slate-100 border-gold-500/40',
    success: 'bg-emerald-950 text-emerald-50 border-emerald-500/40',
    warning: 'bg-gold-100 text-navy-900 border-gold-400',
  };
  const Icon =
    announcement?.severity === 'success'
      ? CheckCircle2
      : announcement?.severity === 'warning'
      ? AlertTriangle
      : Info;

  return (
    <div className="min-h-screen flex flex-col">
      {announcement && !dismissed && (
        <div className={`text-xs border-b px-4 py-2 ${barColors[announcement.severity] || barColors.info}`}>
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 truncate">
              <Icon className="w-3.5 h-3.5 shrink-0 text-gold-400" />
              <span className="font-semibold">{announcement.title}:</span>
              <span className="opacity-90 truncate hidden sm:inline">{announcement.message}</span>
            </div>
            <button onClick={() => setDismissed(true)} className="opacity-70 hover:opacity-100 shrink-0" aria-label="Dismiss announcement">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
