import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Trash2, BookOpen, Scale, GitBranch, FileDown, ArrowRight } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useToast } from '../context/ToastContext';
import { PageHeader, LoadingState, EmptyState } from '../components/UI';

const TYPE_META = {
  lesson: { label: 'Lesson', icon: BookOpen, to: '/awareness' },
  legal_reference: { label: 'Legal Reference', icon: Scale, to: '/legal-library' },
  scenario: { label: 'Scenario', icon: GitBranch, to: '/scenarios' },
  resource: { label: 'PDF Guide', icon: FileDown, to: '/resources' },
};

export default function BookmarksPage() {
  const { showToast } = useToast();
  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch('/api/learning/bookmarks');
      setBookmarks(data.bookmarks || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const remove = async (id) => {
    try {
      await apiFetch(`/api/learning/bookmarks/${id}`, { method: 'DELETE' });
      setBookmarks((prev) => prev.filter((b) => b.id !== id));
      showToast('Bookmark removed.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Saved Library"
        title="Bookmarks & Saved Resources"
        subtitle="Quickly return to important lessons, statutes, photography scenarios, and downloadable PDF guides you saved."
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {loading && <LoadingState />}

        {!loading && bookmarks.length === 0 && (
          <EmptyState
            icon={Bookmark}
            title="No saved bookmarks yet"
            description="Bookmark lessons, legal references, scenarios, or PDF handbooks while browsing to build your personal quick-reference library."
            action={
              <div className="flex flex-wrap justify-center gap-3">
                <Link to="/awareness" className="btn-primary">Browse Lessons</Link>
                <Link to="/legal-library" className="btn-outline">Explore Legal Library</Link>
              </div>
            }
          />
        )}

        {!loading && bookmarks.length > 0 && (
          <div className="grid sm:grid-cols-2 gap-4">
            {bookmarks.map((b) => {
              const meta = TYPE_META[b.item_type] || TYPE_META.lesson;
              const Icon = meta.icon;
              return (
                <div key={b.id} className="card p-5 flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-navy-900 text-gold-400 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-gold-700">{meta.label}</span>
                    <h3 className="font-semibold text-navy-900 mt-0.5 leading-snug">{b.title}</h3>
                    {b.note && <p className="text-xs text-slate-500 mt-1 truncate">{b.note}</p>}
                    <div className="flex items-center gap-4 mt-3">
                      <Link to={meta.to} className="text-xs font-semibold text-navy-900 hover:text-gold-700 inline-flex items-center gap-1">
                        Open <ArrowRight className="w-3 h-3" />
                      </Link>
                      <button onClick={() => remove(b.id)} className="text-xs font-medium text-rose-600 hover:underline inline-flex items-center gap-1">
                        <Trash2 className="w-3 h-3" /> Remove
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
