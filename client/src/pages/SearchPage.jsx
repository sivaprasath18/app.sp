import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, BookOpen, Scale, GitBranch, FileDown, HelpCircle, ArrowRight } from 'lucide-react';
import { apiFetch } from '../api/client';
import { PageHeader, LoadingState, EmptyState } from '../components/UI';

export default function SearchPage() {
  const [params, setParams] = useSearchParams();
  const initialQ = params.get('q') || '';
  const [q, setQ] = useState(initialQ);
  const [type, setType] = useState('all');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  const runSearch = async (queryText, searchType) => {
    setLoading(true);
    try {
      const res = await apiFetch(`/api/content/search?q=${encodeURIComponent(queryText)}&type=${encodeURIComponent(searchType)}`);
      setData(res);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setQ(initialQ);
    runSearch(initialQ, type);
  }, [initialQ, type]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setParams(q.trim() ? { q: q.trim() } : {});
  };

  const applySuggestion = (s) => {
    setQ(s);
    setParams({ q: s });
  };

  const totalResults = data
    ? (data.lessons?.length || 0) +
      (data.legal_references?.length || 0) +
      (data.scenarios?.length || 0) +
      (data.resources?.length || 0) +
      (data.faqs?.length || 0)
    : 0;

  return (
    <div>
      <PageHeader
        eyebrow="Global Search"
        title="Search & Explore PHOTORA"
        subtitle="Instantly search lessons, Indian legal statutes, judgments, real-life scenarios, downloadable PDFs, and FAQs."
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <form onSubmit={handleSubmit} className="card p-4 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search e.g. Article 21, BNS 77, railway station, POCSO, mall..."
              className="input-field pl-11 py-3 text-base"
            />
          </div>
          <button type="submit" className="btn-gold px-7 py-3">
            Search
          </button>
        </form>

        {/* Filter Pills */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'all', label: 'All Content' },
            { id: 'lessons', label: 'Lessons' },
            { id: 'legal', label: 'Legal References' },
            { id: 'scenarios', label: 'Scenarios' },
            { id: 'resources', label: 'PDF Guides' },
            { id: 'faqs', label: 'FAQs' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setType(t.id)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold border transition ${
                type === t.id ? 'bg-navy-900 text-white border-navy-900' : 'bg-white text-slate-600 border-slate-300 hover:border-navy-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Suggestions when query is empty */}
        {!initialQ && data?.suggestions?.length > 0 && (
          <div className="card p-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-gold-600 mb-3">Popular Search Topics</p>
            <div className="flex flex-wrap gap-2">
              {data.suggestions.map((s) => (
                <button
                  key={s}
                  onClick={() => applySuggestion(s)}
                  className="px-4 py-2 rounded-xl bg-navy-50 text-navy-900 text-sm font-medium hover:bg-navy-900 hover:text-gold-400 transition"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {loading && <LoadingState message="Searching PHOTORA library..." />}

        {!loading && initialQ && totalResults === 0 && (
          <EmptyState
            icon={Search}
            title={`No results found for "${initialQ}"`}
            description="Try broader keywords such as privacy, consent, BNS, railway, children, or drone."
            action={<button onClick={() => { setQ(''); setParams({}); }} className="btn-outline">Clear Search</button>}
          />
        )}

        {!loading && initialQ && totalResults > 0 && (
          <div className="space-y-8">
            <p className="text-sm text-slate-600">
              Showing <strong className="text-navy-900">{totalResults}</strong> results for "<strong className="text-navy-900">{initialQ}</strong>"
            </p>

            {data.lessons?.length > 0 && (
              <section className="space-y-3">
                <h2 className="font-display text-xl font-bold text-navy-900 flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-gold-600" /> Educational Lessons ({data.lessons.length})
                </h2>
                <div className="grid md:grid-cols-2 gap-4">
                  {data.lessons.map((l) => (
                    <Link
                      key={l.id}
                      to={l.category === 'legal' ? '/legal-rights' : l.category === 'situations' ? '/situations' : '/awareness'}
                      className="card p-5 hover:border-gold-400 transition"
                    >
                      <span className="text-[11px] font-semibold uppercase text-gold-700">{l.category} • {l.difficulty}</span>
                      <h3 className="font-semibold text-navy-900 mt-1">{l.title}</h3>
                      <p className="text-xs text-slate-600 mt-1.5 line-clamp-2">{l.summary}</p>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {data.legal_references?.length > 0 && (
              <section className="space-y-3">
                <h2 className="font-display text-xl font-bold text-navy-900 flex items-center gap-2">
                  <Scale className="w-5 h-5 text-gold-600" /> Legal References ({data.legal_references.length})
                </h2>
                <div className="grid md:grid-cols-2 gap-4">
                  {data.legal_references.map((r) => (
                    <Link key={r.id} to="/legal-library" className="card p-5 hover:border-gold-400 transition">
                      <span className="text-[11px] font-semibold text-navy-800 bg-navy-50 px-2 py-0.5 rounded-full">{r.ref_type}</span>
                      <h3 className="font-semibold text-navy-900 mt-2">{r.title}</h3>
                      <p className="text-xs text-gold-700 font-medium mt-0.5">{r.citation}</p>
                      <p className="text-xs text-slate-600 mt-1.5 line-clamp-2">{r.summary}</p>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {data.scenarios?.length > 0 && (
              <section className="space-y-3">
                <h2 className="font-display text-xl font-bold text-navy-900 flex items-center gap-2">
                  <GitBranch className="w-5 h-5 text-gold-600" /> Scenarios ({data.scenarios.length})
                </h2>
                <div className="grid md:grid-cols-2 gap-4">
                  {data.scenarios.map((s) => (
                    <Link key={s.id} to="/scenarios" className="card p-5 hover:border-gold-400 transition">
                      <span className="text-[11px] font-semibold text-gold-700">{s.location_type}</span>
                      <h3 className="font-semibold text-navy-900 mt-1">{s.title}</h3>
                      <p className="text-xs text-slate-600 mt-1.5 line-clamp-2">{s.situation}</p>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {data.resources?.length > 0 && (
              <section className="space-y-3">
                <h2 className="font-display text-xl font-bold text-navy-900 flex items-center gap-2">
                  <FileDown className="w-5 h-5 text-gold-600" /> PDF Guides ({data.resources.length})
                </h2>
                <div className="grid md:grid-cols-2 gap-4">
                  {data.resources.map((res) => (
                    <Link key={res.id} to="/resources" className="card p-5 hover:border-gold-400 transition flex items-center justify-between gap-3">
                      <div>
                        <h3 className="font-semibold text-navy-900">{res.title}</h3>
                        <p className="text-xs text-slate-500 mt-0.5">{res.category} • {res.page_count} pages</p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-gold-600 shrink-0" />
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {data.faqs?.length > 0 && (
              <section className="space-y-3">
                <h2 className="font-display text-xl font-bold text-navy-900 flex items-center gap-2">
                  <HelpCircle className="w-5 h-5 text-gold-600" /> FAQs ({data.faqs.length})
                </h2>
                <div className="space-y-3">
                  {data.faqs.map((f) => (
                    <div key={f.id} className="card p-5">
                      <h3 className="font-semibold text-navy-900 text-sm">{f.question}</h3>
                      <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">{f.answer}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
