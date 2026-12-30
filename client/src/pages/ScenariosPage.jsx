import React, { useEffect, useState, useCallback } from 'react';
import { MapPin, CheckCircle2, XCircle, Scale, Bookmark, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PageHeader, DifficultyBadge, LoadingState, ErrorState } from '../components/UI';

export default function ScenariosPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [scenarios, setScenarios] = useState([]);
  const [locFilter, setLocFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [results, setResults] = useState({}); // { [id]: responseObj }

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch(`/api/learning/scenarios?location_type=${encodeURIComponent(locFilter)}`);
      const list = data.scenarios || [];
      setScenarios(list);
      const pre = {};
      list.forEach((s) => {
        if (s.user_attempt) pre[s.id] = s.user_attempt;
      });
      setResults(pre);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [locFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const answerScenario = async (scenarioId, optionIdx) => {
    try {
      const res = await apiFetch(`/api/learning/scenarios/${scenarioId}/answer`, {
        method: 'POST',
        body: JSON.stringify({ selected_index: optionIdx }),
      });
      setResults((prev) => ({ ...prev, [scenarioId]: res }));
      showToast(res.is_correct ? 'Great legal judgment!' : 'Review the legal analysis below.', res.is_correct ? 'success' : 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const toggleBookmark = async (s) => {
    if (!user) {
      showToast('Please log in to bookmark scenarios.', 'info');
      return;
    }
    try {
      const res = await apiFetch('/api/learning/bookmarks/toggle', {
        method: 'POST',
        body: JSON.stringify({ item_type: 'scenario', item_id: s.id, title: s.title, note: s.location_type }),
      });
      setScenarios((prev) => prev.map((x) => (x.id === s.id ? { ...x, is_bookmarked: res.bookmarked } : x)));
      showToast(res.message, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const locations = [
    'all',
    'Railway Station',
    'Shopping Mall',
    'Public Street',
    'College Campus',
    'Hospital',
    'Government / Defence',
    'Digital / Online',
    'Courtroom',
    'Public Event',
    'Heritage Monument',
    'Metro Rail',
    'Public Park',
    'Residential Area',
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Decision Simulator"
        title="Scenario-Based Learning"
        subtitle="Practice making lawful, safe, and ethical decisions across 18 realistic public photography situations in India."
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="flex flex-wrap gap-2">
          {locations.map((loc) => (
            <button
              key={loc}
              onClick={() => setLocFilter(loc)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
                locFilter === loc
                  ? 'bg-navy-900 text-white border-navy-900'
                  : 'bg-white text-slate-600 border-slate-300 hover:border-navy-800'
              }`}
            >
              {loc === 'all' ? 'All Locations (18)' : loc}
            </button>
          ))}
        </div>

        {loading && <LoadingState />}
        {error && <ErrorState message={error} onRetry={load} />}

        {!loading && !error && (
          <div className="grid lg:grid-cols-2 gap-6">
            {scenarios.map((s) => {
              const attempt = results[s.id];
              return (
                <div key={s.id} className="card p-6 flex flex-col">
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-navy-50 text-navy-800 border border-navy-100">
                        <MapPin className="w-3 h-3 text-gold-600" /> {s.location_type}
                      </span>
                      <DifficultyBadge level={s.difficulty} />
                    </div>
                    <button
                      onClick={() => toggleBookmark(s)}
                      className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
                      title="Bookmark scenario"
                    >
                      <Bookmark className={`w-4 h-4 ${s.is_bookmarked ? 'fill-gold-500 text-gold-600' : ''}`} />
                    </button>
                  </div>

                  <h3 className="font-display text-xl font-bold text-navy-900 mb-2">{s.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-3 bg-slate-50 rounded-xl p-3.5 border border-slate-100">
                    {s.situation}
                  </p>
                  <p className="text-sm font-semibold text-navy-900 mb-3">{s.question}</p>

                  <div className="space-y-2 mb-4">
                    {s.options.map((opt, idx) => {
                      let cls = 'border-slate-200 bg-white hover:border-gold-400 text-slate-700';
                      if (attempt) {
                        if (idx === attempt.best_option_index) {
                          cls = 'border-emerald-500 bg-emerald-50 text-emerald-900 font-medium';
                        } else if (idx === attempt.selected_index && !attempt.is_correct) {
                          cls = 'border-rose-400 bg-rose-50 text-rose-800';
                        } else {
                          cls = 'border-slate-100 bg-slate-50 text-slate-400';
                        }
                      }
                      return (
                        <button
                          key={idx}
                          onClick={() => answerScenario(s.id, idx)}
                          className={`w-full text-left p-3 rounded-xl border text-xs sm:text-sm transition flex items-start gap-2.5 ${cls}`}
                        >
                          <span className="font-bold shrink-0">{String.fromCharCode(65 + idx)}.</span>
                          <span className="flex-1">{opt}</span>
                          {attempt && idx === attempt.best_option_index && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />}
                          {attempt && idx === attempt.selected_index && !attempt.is_correct && <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />}
                        </button>
                      );
                    })}
                  </div>

                  {attempt && (
                    <div className="mt-auto rounded-xl bg-navy-900 text-white p-4 text-xs leading-relaxed space-y-2 animate-fade-in">
                      <p className="font-bold text-gold-400 uppercase tracking-wider flex items-center gap-1.5">
                        <Scale className="w-3.5 h-3.5" /> Legal Analysis • {s.applicable_laws}
                      </p>
                      <p className="text-slate-100">{attempt.legal_analysis}</p>
                      <p className="text-emerald-300 flex items-start gap-1.5 pt-1 border-t border-navy-700">
                        <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                        <span><strong>Recommended Action:</strong> {attempt.recommended_action}</span>
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
