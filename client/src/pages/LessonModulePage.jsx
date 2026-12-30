import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Camera,
  MapPin,
  ShieldCheck,
  Home,
  Baby,
  HeartHandshake,
  Scale,
  BookOpen,
  UserCheck,
  Train,
  Building2,
  Landmark,
  Clock,
  CheckCircle2,
  Bookmark,
  ChevronRight,
  AlertCircle,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PageHeader, DifficultyBadge, LoadingState, ErrorState } from '../components/UI';

const ICON_MAP = {
  Camera,
  MapPin,
  ShieldCheck,
  Home,
  Baby,
  HeartHandshake,
  Scale,
  BookOpen,
  UserCheck,
  Train,
  Building2,
  Landmark,
};

export default function LessonModulePage({ category, eyebrow, title, subtitle }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [lessons, setLessons] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadLessons = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch(`/api/content/lessons?category=${encodeURIComponent(category)}`);
      setLessons(data.lessons || []);
      if (data.lessons && data.lessons.length > 0) {
        setSelected((prev) => {
          const found = prev ? data.lessons.find((l) => l.id === prev.id) : null;
          return found || data.lessons[0];
        });
      } else {
        setSelected(null);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [category]);

  useEffect(() => {
    loadLessons();
  }, [loadLessons]);

  const toggleComplete = async (lesson) => {
    if (!user) {
      showToast('Please log in to track completed lessons.', 'info');
      return;
    }
    setSaving(true);
    try {
      const res = await apiFetch('/api/learning/progress/toggle', {
        method: 'POST',
        body: JSON.stringify({ lesson_id: lesson.id }),
      });
      setLessons((prev) =>
        prev.map((l) => (l.id === lesson.id ? { ...l, is_completed: res.completed } : l))
      );
      setSelected((prev) => (prev && prev.id === lesson.id ? { ...prev, is_completed: res.completed } : prev));
      showToast(res.message, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleBookmark = async (lesson) => {
    if (!user) {
      showToast('Please log in to bookmark lessons.', 'info');
      return;
    }
    try {
      const res = await apiFetch('/api/learning/bookmarks/toggle', {
        method: 'POST',
        body: JSON.stringify({
          item_type: 'lesson',
          item_id: lesson.id,
          title: lesson.title,
          note: lesson.legal_basis || '',
        }),
      });
      setLessons((prev) =>
        prev.map((l) => (l.id === lesson.id ? { ...l, is_bookmarked: res.bookmarked } : l))
      );
      setSelected((prev) => (prev && prev.id === lesson.id ? { ...prev, is_bookmarked: res.bookmarked } : prev));
      showToast(res.message, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const completedCount = lessons.filter((l) => l.is_completed).length;

  return (
    <div>
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        subtitle={subtitle}
        actions={
          <Link to="/quiz" className="btn-gold">
            Test Your Knowledge
          </Link>
        }
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {loading && <LoadingState />}
        {error && <ErrorState message={error} onRetry={loadLessons} />}

        {!loading && !error && lessons.length === 0 && (
          <div className="card p-10 text-center text-slate-600">No lessons available in this module yet.</div>
        )}

        {!loading && !error && lessons.length > 0 && (
          <div className="grid lg:grid-cols-12 gap-6">
            {/* Sidebar Lesson List */}
            <aside className="lg:col-span-4 space-y-3">
              <div className="flex items-center justify-between px-1 mb-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {lessons.length} Modules
                </p>
                {user && (
                  <p className="text-xs font-semibold text-emerald-700">
                    {completedCount}/{lessons.length} completed
                  </p>
                )}
              </div>

              {lessons.map((lesson) => {
                const Icon = ICON_MAP[lesson.icon_name] || BookOpen;
                const active = selected?.id === lesson.id;
                return (
                  <button
                    key={lesson.id}
                    onClick={() => setSelected(lesson)}
                    className={`w-full text-left p-4 rounded-2xl border transition-all duration-150 flex items-start gap-3 ${
                      active
                        ? 'bg-navy-900 text-white border-navy-900 shadow-elevated'
                        : 'bg-white text-navy-900 border-slate-200 hover:border-gold-400'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        active ? 'bg-gold-500 text-navy-950' : 'bg-navy-50 text-navy-800'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-sm leading-snug">{lesson.title}</p>
                        {lesson.is_completed && (
                          <CheckCircle2 className={`w-4 h-4 shrink-0 ${active ? 'text-gold-400' : 'text-emerald-600'}`} />
                        )}
                      </div>
                      <div className={`flex items-center gap-2 mt-1.5 text-[11px] ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                        <Clock className="w-3 h-3" /> {lesson.reading_time_min} min
                        <span>•</span>
                        <span className="capitalize">{lesson.difficulty}</span>
                      </div>
                    </div>
                    <ChevronRight className={`w-4 h-4 shrink-0 mt-1 ${active ? 'text-gold-400' : 'text-slate-300'}`} />
                  </button>
                );
              })}
            </aside>

            {/* Active Lesson Reader */}
            <article className="lg:col-span-8">
              {selected && (
                <div className="card p-6 sm:p-8 lg:p-10 animate-fade-in">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <DifficultyBadge level={selected.difficulty} />
                      {selected.subcategory && (
                        <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-navy-50 text-navy-800">
                          {selected.subcategory}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                        <Clock className="w-3.5 h-3.5" /> {selected.reading_time_min} min read
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => toggleBookmark(selected)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition ${
                          selected.is_bookmarked
                            ? 'bg-gold-100 border-gold-400 text-navy-900'
                            : 'border-slate-300 text-slate-600 hover:border-navy-800'
                        }`}
                      >
                        <Bookmark className={`w-3.5 h-3.5 ${selected.is_bookmarked ? 'fill-gold-500 text-gold-600' : ''}`} />
                        {selected.is_bookmarked ? 'Saved' : 'Bookmark'}
                      </button>
                    </div>
                  </div>

                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-navy-900 leading-tight">
                    {selected.title}
                  </h2>

                  {selected.legal_basis && (
                    <div className="mt-4 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-navy-50 border border-navy-100 text-xs font-semibold text-navy-900">
                      <Scale className="w-4 h-4 text-gold-600 shrink-0" />
                      Legal Basis: {selected.legal_basis}
                    </div>
                  )}

                  <p className="mt-5 text-base font-medium text-slate-700 leading-relaxed border-l-4 border-gold-500 pl-4 bg-gold-50/60 py-3 pr-3 rounded-r-xl">
                    {selected.summary}
                  </p>

                  {/* Body text preserving line breaks & bullets */}
                  <div className="mt-6 space-y-4 text-sm sm:text-[15px] text-slate-700 leading-relaxed whitespace-pre-line">
                    {selected.content}
                  </div>

                  {/* Key Takeaways */}
                  {Array.isArray(selected.key_takeaways) && selected.key_takeaways.length > 0 && (
                    <div className="mt-8 rounded-2xl bg-navy-900 text-white p-6">
                      <h3 className="text-sm font-semibold uppercase tracking-wider text-gold-400 mb-3">
                        Key Takeaways
                      </h3>
                      <ul className="space-y-2.5">
                        {selected.key_takeaways.map((pt, i) => (
                          <li key={i} className="flex items-start gap-2.5 text-sm text-slate-100">
                            <CheckCircle2 className="w-4 h-4 text-gold-400 mt-0.5 shrink-0" />
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Awareness Disclaimer */}
                  <div className="mt-6 flex items-start gap-2.5 text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                    <AlertCircle className="w-4 h-4 text-gold-600 shrink-0 mt-0.5" />
                    <p>
                      Rules may vary depending on local administration, venue signage, and evolving notifications. This content is for general legal awareness only — not formal legal advice.
                    </p>
                  </div>

                  {/* Bottom Action Bar */}
                  <div className="mt-8 pt-6 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                    <button
                      onClick={() => toggleComplete(selected)}
                      disabled={saving}
                      className={selected.is_completed ? 'btn-gold' : 'btn-primary'}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {selected.is_completed ? 'Completed (Click to Undo)' : 'Mark Lesson as Completed'}
                    </button>

                    <div className="flex gap-2">
                      <Link to="/scenarios" className="btn-outline text-xs py-2">
                        Practice Scenarios
                      </Link>
                      <Link to="/legal-library" className="btn-outline text-xs py-2">
                        View Official Sources
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </article>
          </div>
        )}
      </div>
    </div>
  );
}
