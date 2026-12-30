import React, { useEffect, useState, useCallback } from 'react';
import { ExternalLink, Scale, Bookmark, Search, CheckCircle2, Calendar } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PageHeader, LoadingState, ErrorState } from '../components/UI';

export default function LegalLibraryPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [refs, setRefs] = useState([]);
  const [refType, setRefType] = useState('all');
  const [category, setCategory] = useState('all');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams();
      if (refType !== 'all') qs.set('ref_type', refType);
      if (category !== 'all') qs.set('category', category);
      if (q.trim()) qs.set('q', q.trim());
      const data = await apiFetch(`/api/content/legal-references?${qs.toString()}`);
      setRefs(data.references || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [refType, category, q]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  const toggleBookmark = async (r) => {
    if (!user) {
      showToast('Please log in to bookmark legal references.', 'info');
      return;
    }
    try {
      const res = await apiFetch('/api/learning/bookmarks/toggle', {
        method: 'POST',
        body: JSON.stringify({
          item_type: 'legal_reference',
          item_id: r.id,
          title: r.title,
          note: r.citation,
        }),
      });
      setRefs((prev) => prev.map((x) => (x.id === r.id ? { ...x, is_bookmarked: res.bookmarked } : x)));
      showToast(res.message, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const types = ['all', 'Constitution', 'Statute', 'Judgment', 'Circular', 'Rules'];
  const cats = ['all', 'Constitutional Rights', 'Privacy', 'Criminal Law', 'Cyber & Data Law', 'Child Protection', 'Transit & Places', 'Security & Restricted Zones', 'Aerial & Equipment', 'Intellectual Property'];

  return (
    <div>
      <PageHeader
        eyebrow="Verified Primary Sources"
        title="Legal Reference Library"
        subtitle="Browse Indian constitutional articles, Supreme Court judgments, BNS 2023 & IT Act statutes, official circulars, and verified government links."
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        {/* Filters Bar */}
        <div className="card p-5 grid md:grid-cols-12 gap-4">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search section, case name, keyword..."
              className="input-field pl-10"
            />
          </div>
          <div className="md:col-span-3">
            <select value={refType} onChange={(e) => setRefType(e.target.value)} className="input-field">
              {types.map((t) => (
                <option key={t} value={t}>{t === 'all' ? 'All Document Types' : t}</option>
              ))}
            </select>
          </div>
          <div className="md:col-span-4">
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-field">
              {cats.map((c) => (
                <option key={c} value={c}>{c === 'all' ? 'All Legal Topics' : c}</option>
              ))}
            </select>
          </div>
        </div>

        {loading && <LoadingState />}
        {error && <ErrorState message={error} onRetry={load} />}

        {!loading && !error && (
          <div className="grid md:grid-cols-2 gap-6">
            {refs.length === 0 ? (
              <div className="md:col-span-2 card p-10 text-center text-slate-500">
                No legal references match your current filters.
              </div>
            ) : (
              refs.map((r) => (
                <div key={r.id} className="card p-6 flex flex-col hover:border-gold-400 transition">
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-navy-900 text-gold-400">
                        {r.ref_type}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-navy-50 text-navy-800 border border-navy-100">
                        {r.category}
                      </span>
                    </div>
                    <button
                      onClick={() => toggleBookmark(r)}
                      className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
                      title="Save reference"
                    >
                      <Bookmark className={`w-4 h-4 ${r.is_bookmarked ? 'fill-gold-500 text-gold-600' : ''}`} />
                    </button>
                  </div>

                  <h3 className="font-display text-xl font-bold text-navy-900 leading-snug">{r.title}</h3>
                  <p className="mt-1.5 text-xs font-semibold text-gold-700 inline-flex items-center gap-1.5">
                    <Scale className="w-3.5 h-3.5" /> {r.citation} {r.year ? `(${r.year})` : ''}
                  </p>

                  <p className="mt-3 text-sm text-slate-700 leading-relaxed">{r.summary}</p>

                  <div className="mt-3 p-3 rounded-xl bg-navy-50/70 border border-navy-100 text-xs text-slate-700 leading-relaxed">
                    <strong className="text-navy-900">Relevance to Photography:</strong> {r.relevance_to_photography}
                  </div>

                  <div className="mt-auto pt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 text-xs">
                    <div className="flex items-center gap-3 text-slate-500">
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" /> {String(r.verified_date).slice(0, 10)}
                      </span>
                    </div>
                    <a
                      href={r.source_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 font-semibold text-navy-900 hover:text-gold-700 transition"
                    >
                      {r.source_name} <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
