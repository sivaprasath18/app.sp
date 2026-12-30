import React, { useEffect, useState, useCallback } from 'react';
import { FileDown, Bookmark, FileText, Eye, X } from 'lucide-react';
import { apiFetch, downloadWithAuth } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PageHeader, LoadingState, ErrorState } from '../components/UI';

export default function ResourcesPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [resources, setResources] = useState([]);
  const [preview, setPreview] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch('/api/content/resources');
      setResources(data.resources || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleDownload = async (res) => {
    setDownloadingId(res.id);
    try {
      await downloadWithAuth(`/api/content/resources/${res.id}/download`, res.file_label || `${res.slug}.pdf`);
      setResources((prev) =>
        prev.map((r) => (r.id === res.id ? { ...r, download_count: r.download_count + 1 } : r))
      );
      showToast(`Downloaded "${res.title}" (PDF).`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDownloadingId(null);
    }
  };

  const toggleBookmark = async (r) => {
    if (!user) {
      showToast('Please log in to save PDF guides.', 'info');
      return;
    }
    try {
      const res = await apiFetch('/api/learning/bookmarks/toggle', {
        method: 'POST',
        body: JSON.stringify({ item_type: 'resource', item_id: r.id, title: r.title, note: r.category }),
      });
      setResources((prev) => prev.map((x) => (x.id === r.id ? { ...x, is_bookmarked: res.bookmarked } : x)));
      showToast(res.message, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Offline Handbooks"
        title="Downloadable PDF Resources"
        subtitle="Dynamically generated, professionally formatted PDF field guides, checklists, and Indian legal compendiums ready to save or print."
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {loading && <LoadingState />}
        {error && <ErrorState message={error} onRetry={load} />}

        {!loading && !error && (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {resources.map((r) => (
              <div key={r.id} className="card p-6 flex flex-col hover:border-gold-400 hover:-translate-y-0.5 transition">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-2xl bg-navy-900 text-gold-400 flex items-center justify-center">
                    <FileText className="w-6 h-6" />
                  </div>
                  <button
                    onClick={() => toggleBookmark(r)}
                    className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
                    title="Bookmark PDF"
                  >
                    <Bookmark className={`w-4 h-4 ${r.is_bookmarked ? 'fill-gold-500 text-gold-600' : ''}`} />
                  </button>
                </div>

                <span className="text-[11px] font-semibold uppercase tracking-wider text-gold-700">
                  {r.category} • {r.page_count} pages
                </span>
                <h3 className="font-display text-xl font-bold text-navy-900 mt-1 leading-snug">{r.title}</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed flex-1">{r.description}</p>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button onClick={() => setPreview(r)} className="btn-outline py-2 px-3 text-xs">
                    <Eye className="w-3.5 h-3.5" /> Preview
                  </button>
                  <button
                    onClick={() => handleDownload(r)}
                    disabled={downloadingId === r.id}
                    className="btn-gold py-2 px-4 text-xs"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    {downloadingId === r.id ? 'Generating...' : 'Download PDF'}
                  </button>
                </div>
                <p className="text-[11px] text-slate-400 mt-2 text-right">{r.download_count} downloads</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Preview Modal */}
      {preview && (
        <div className="fixed inset-0 z-[90] bg-navy-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-elevated animate-fade-up">
            <div className="bg-navy-900 text-white px-6 py-5 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-gold-400">{preview.category} • PDF Preview</p>
                <h3 className="font-display text-2xl font-bold mt-1">{preview.title}</h3>
              </div>
              <button onClick={() => setPreview(null)} className="p-1.5 rounded-lg hover:bg-navy-800">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-5 flex-1">
              <p className="text-sm text-slate-600 italic border-l-4 border-gold-500 pl-3">{preview.description}</p>
              {preview.sections?.map((sec, i) => (
                <div key={i}>
                  <h4 className="font-semibold text-navy-900 mb-1.5">{i + 1}. {sec.heading}</h4>
                  <p className="text-sm text-slate-600 mb-2">{sec.body}</p>
                  {sec.points?.length > 0 && (
                    <ul className="list-disc pl-5 space-y-1 text-sm text-slate-700">
                      {sec.points.map((pt, j) => (
                        <li key={j}>{pt}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-3">
              <button onClick={() => setPreview(null)} className="btn-outline py-2">Close</button>
              <button onClick={() => handleDownload(preview)} className="btn-gold py-2">
                <FileDown className="w-4 h-4" /> Download Full PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
