import React, { useEffect, useState, useCallback } from 'react';
import { ChevronLeft, ChevronRight, RotateCw, CheckCircle2, Sparkles, Scale } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PageHeader, DifficultyBadge, LoadingState, ProgressBar } from '../components/UI';

export default function FlashcardsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [cards, setCards] = useState([]);
  const [category, setCategory] = useState('all');
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadCards = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch(`/api/learning/flashcards?category=${encodeURIComponent(category)}`);
      setCards(data.flashcards || []);
      setIdx(0);
      setFlipped(false);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [category, showToast]);

  useEffect(() => {
    loadCards();
  }, [loadCards]);

  const categories = ['all', 'Constitution', 'Judgments', 'BNS 2023', 'Cyber Law', 'Child Safety', 'Locations', 'Ethics & Consent'];
  const current = cards[idx];
  const masteredCount = cards.filter((c) => c.status === 'mastered').length;

  const setMastery = async (status) => {
    if (!current) return;
    if (!user) {
      showToast('Log in to save flashcard mastery progress.', 'info');
      return;
    }
    try {
      await apiFetch(`/api/learning/flashcards/${current.id}/mastery`, {
        method: 'POST',
        body: JSON.stringify({ status }),
      });
      setCards((prev) => prev.map((c) => (c.id === current.id ? { ...c, status } : c)));
      showToast(status === 'mastered' ? 'Marked as mastered!' : 'Saved for review.', 'success');
      if (idx < cards.length - 1) {
        setFlipped(false);
        setTimeout(() => setIdx((i) => i + 1), 150);
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Active Recall"
        title="Legal Awareness Flashcards"
        subtitle="Flip cards to quickly memorize key Indian constitutional articles, Supreme Court judgments, BNS 2023 sections, and consent concepts."
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        {/* Category Filters */}
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition capitalize ${
                category === cat
                  ? 'bg-navy-900 text-white border-navy-900'
                  : 'bg-white text-slate-600 border-slate-300 hover:border-navy-800'
              }`}
            >
              {cat === 'all' ? 'All Decks' : cat}
            </button>
          ))}
        </div>

        {loading && <LoadingState />}

        {!loading && cards.length > 0 && current && (
          <>
            <div className="card p-4 flex items-center justify-between gap-4">
              <div className="flex-1">
                <div className="flex justify-between text-xs font-semibold text-navy-900 mb-1.5">
                  <span>Card {idx + 1} of {cards.length}</span>
                  <span className="text-emerald-700">{masteredCount} mastered</span>
                </div>
                <ProgressBar value={cards.length ? (masteredCount / cards.length) * 100 : 0} />
              </div>
            </div>

            {/* 3D Flip Card */}
            <div
              onClick={() => setFlipped(!flipped)}
              className="perspective-1000 cursor-pointer select-none mx-auto"
            >
              <div
                className={`relative w-full min-h-[300px] sm:min-h-[340px] transition-transform duration-500 transform-style-3d ${
                  flipped ? 'rotate-y-180' : ''
                }`}
              >
                {/* Front Face */}
                <div className="absolute inset-0 backface-hidden rounded-3xl bg-navy-900 text-white border-2 border-gold-500/40 shadow-elevated p-8 sm:p-10 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-widest text-gold-400">
                      {current.category}
                    </span>
                    <DifficultyBadge level={current.difficulty} />
                  </div>
                  <div className="text-center my-auto py-6">
                    <h2 className="font-display text-3xl sm:text-4xl font-bold leading-snug">
                      {current.front_term}
                    </h2>
                    {current.legal_citation && (
                      <p className="mt-3 text-sm text-gold-300 inline-flex items-center gap-1.5">
                        <Scale className="w-4 h-4" /> {current.legal_citation}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <RotateCw className="w-3.5 h-3.5" /> Tap card to reveal explanation
                    </span>
                    {current.status === 'mastered' && (
                      <span className="text-emerald-400 font-semibold inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Mastered
                      </span>
                    )}
                  </div>
                </div>

                {/* Back Face */}
                <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-3xl bg-white text-navy-900 border-2 border-gold-500 shadow-elevated p-8 sm:p-10 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-widest text-gold-600">
                      Definition & Application
                    </span>
                    <span className="text-xs font-medium text-slate-500">{current.legal_citation}</span>
                  </div>
                  <div className="my-auto py-4">
                    <p className="text-base sm:text-lg text-slate-800 leading-relaxed font-medium">
                      {current.back_definition}
                    </p>
                  </div>
                  <p className="text-xs text-slate-400 text-center">Tap again to flip back</p>
                </div>
              </div>
            </div>

            {/* Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                onClick={() => { setFlipped(false); setIdx((i) => Math.max(0, i - 1)); }}
                disabled={idx === 0}
                className="btn-outline"
              >
                <ChevronLeft className="w-4 h-4" /> Prev
              </button>

              <div className="flex gap-2.5">
                <button
                  onClick={() => setMastery('learning')}
                  className="btn-outline border-amber-300 text-amber-800 hover:bg-amber-50"
                >
                  Review Later
                </button>
                <button
                  onClick={() => setMastery('mastered')}
                  className="btn-gold"
                >
                  <Sparkles className="w-4 h-4" /> Mark Mastered
                </button>
              </div>

              <button
                onClick={() => { setFlipped(false); setIdx((i) => Math.min(cards.length - 1, i + 1)); }}
                disabled={idx === cards.length - 1}
                className="btn-outline"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
