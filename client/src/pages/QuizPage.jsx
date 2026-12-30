import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Brain,
  Clock,
  CheckCircle2,
  XCircle,
  RotateCcw,
  ArrowRight,
  ArrowLeft,
  Award,
  Scale,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PageHeader, DifficultyBadge, LoadingState, ProgressBar } from '../components/UI';

export default function QuizPage({ examMode = false }) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [phase, setPhase] = useState('setup'); // setup | active | results
  const [difficulty, setDifficulty] = useState(examMode ? 'mixed' : 'beginner');
  const [questionCount, setQuestionCount] = useState(examMode ? 20 : 12);
  const [questions, setQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({}); // { [questionId]: optionIndex }
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const EXAM_DURATION_SEC = 15 * 60; // 15 minutes
  const timerRef = useRef(null);

  useEffect(() => {
    if (phase === 'active') {
      timerRef.current = setInterval(() => {
        setElapsed((prev) => prev + 1);
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [phase]);

  // Auto-submit when timed exam hits 0
  useEffect(() => {
    if (examMode && phase === 'active' && elapsed >= EXAM_DURATION_SEC) {
      showToast('Time is up! Submitting your examination automatically.', 'info');
      submitQuiz();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elapsed, examMode, phase]);

  const startQuiz = async () => {
    setLoading(true);
    try {
      const diffParam = examMode ? 'mixed' : difficulty;
      const data = await apiFetch(
        `/api/learning/quiz-questions?difficulty=${encodeURIComponent(diffParam)}&limit=${questionCount}`
      );
      if (!data.questions || data.questions.length === 0) {
        showToast('No questions found for this selection.', 'error');
        return;
      }
      setQuestions(data.questions);
      setAnswers({});
      setCurrentIdx(0);
      setElapsed(0);
      setResult(null);
      setPhase('active');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const submitQuiz = async () => {
    setSubmitting(true);
    try {
      const payload = {
        mode: examMode ? 'exam' : 'quiz',
        difficulty: examMode ? 'mixed' : difficulty,
        duration_seconds: elapsed,
        answers: questions.map((q) => ({
          question_id: q.id,
          selected_index: answers[q.id] !== undefined ? answers[q.id] : -1,
        })),
      };
      const res = await apiFetch('/api/learning/quiz/submit', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setResult(res);
      setPhase('results');
      if (res.saved) {
        showToast('Your score has been saved to your dashboard!', 'success');
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const formatTime = (sec) => {
    const s = Math.max(0, sec);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  };

  const answeredCount = Object.keys(answers).length;
  const activeQ = questions[currentIdx];
  const remaining = Math.max(0, EXAM_DURATION_SEC - elapsed);

  return (
    <div>
      <PageHeader
        eyebrow={examMode ? 'Timed Assessment' : 'Interactive Quiz'}
        title={examMode ? 'Practice Examination' : 'Test Your Legal Awareness'}
        subtitle={
          examMode
            ? 'Complete a 15-minute timed examination covering constitutional rights, privacy, BNS 2023, IT Act, and real-life public photography rules.'
            : 'Choose your difficulty level, answer multiple-choice questions, and review detailed Indian legal explanations immediately.'
        }
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {loading && <LoadingState message="Preparing questions..." />}

        {/* SETUP PHASE */}
        {!loading && phase === 'setup' && (
          <div className="card p-8 sm:p-10 animate-fade-up">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-2xl bg-navy-900 text-gold-400 flex items-center justify-center">
                {examMode ? <Clock className="w-6 h-6" /> : <Brain className="w-6 h-6" />}
              </div>
              <div>
                <h2 className="font-display text-2xl font-bold text-navy-900">
                  {examMode ? 'Examination Rules' : 'Configure Your Quiz'}
                </h2>
                <p className="text-sm text-slate-500">
                  {examMode ? 'Pass mark: 60% • Timer: 15 minutes' : 'Instant score calculation & legal explanations'}
                </p>
              </div>
            </div>

            {examMode ? (
              <div className="space-y-3 mb-8 text-sm text-slate-700 bg-navy-50 rounded-2xl p-5 border border-navy-100">
                <p>• <strong>20 randomized questions</strong> across Beginner, Intermediate, and Advanced levels.</p>
                <p>• <strong>15-minute countdown timer</strong> — auto-submits when time expires.</p>
                <p>• You can navigate back and forth between questions before submitting.</p>
                <p>• Scoring <strong>60% or higher</strong> qualifies toward your Course Completion Certificate (once 4+ lessons are completed).</p>
              </div>
            ) : (
              <div className="space-y-6 mb-8">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                    Select Difficulty Level
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      { id: 'beginner', label: 'Beginner', desc: '12 core basics' },
                      { id: 'intermediate', label: 'Intermediate', desc: 'BNS & locations' },
                      { id: 'advanced', label: 'Advanced', desc: 'Nuances & case law' },
                      { id: 'mixed', label: 'All Levels', desc: 'Full 36 Q bank' },
                    ].map((lvl) => (
                      <button
                        key={lvl.id}
                        type="button"
                        onClick={() => setDifficulty(lvl.id)}
                        className={`p-3.5 rounded-xl border text-left transition ${
                          difficulty === lvl.id
                            ? 'bg-navy-900 text-white border-navy-900 shadow-sm'
                            : 'bg-white text-navy-900 border-slate-200 hover:border-gold-400'
                        }`}
                      >
                        <p className="font-semibold text-sm">{lvl.label}</p>
                        <p className={`text-[11px] mt-0.5 ${difficulty === lvl.id ? 'text-gold-300' : 'text-slate-500'}`}>
                          {lvl.desc}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                    Number of Questions
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {[6, 10, 12, 20, 36].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setQuestionCount(n)}
                        className={`px-4 py-2 rounded-lg text-sm font-semibold border transition ${
                          questionCount === n
                            ? 'bg-gold-500 text-navy-950 border-gold-500'
                            : 'bg-white text-slate-700 border-slate-300 hover:border-navy-800'
                        }`}
                      >
                        {n} Questions
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {!user && (
              <div className="mb-6 rounded-xl bg-gold-50 border border-gold-200 px-4 py-3 text-xs text-navy-900">
                Tip: <Link to="/auth" className="font-bold underline">Log in or register</Link> so your quiz scores and progress are saved permanently for certificates and achievements.
              </div>
            )}

            <button onClick={startQuiz} className="btn-gold px-8 py-3 text-sm">
              {examMode ? 'Begin Timed Examination' : 'Start Interactive Quiz'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* ACTIVE QUIZ PHASE */}
        {!loading && phase === 'active' && activeQ && (
          <div className="space-y-5 animate-fade-in">
            {/* Progress & Timer Bar */}
            <div className="card p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex-1 min-w-[200px]">
                <div className="flex justify-between text-xs font-semibold text-navy-900 mb-1.5">
                  <span>Question {currentIdx + 1} of {questions.length}</span>
                  <span>{answeredCount} answered</span>
                </div>
                <ProgressBar value={((currentIdx + 1) / questions.length) * 100} />
              </div>

              <div
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl font-mono text-sm font-bold ${
                  examMode && remaining < 120
                    ? 'bg-red-100 text-red-700 animate-pulse'
                    : 'bg-navy-900 text-gold-400'
                }`}
              >
                <Clock className="w-4 h-4" />
                {examMode ? formatTime(remaining) : formatTime(elapsed)}
              </div>
            </div>

            {/* Question Card */}
            <div className="card p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2 mb-4">
                <DifficultyBadge level={activeQ.difficulty} />
                <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-navy-50 text-navy-800">
                  {activeQ.category}
                </span>
                {activeQ.legal_ref && (
                  <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                    <Scale className="w-3.5 h-3.5 text-gold-600" /> {activeQ.legal_ref}
                  </span>
                )}
              </div>

              <h2 className="font-display text-xl sm:text-2xl font-bold text-navy-900 leading-snug mb-6">
                {activeQ.question}
              </h2>

              <div className="space-y-3">
                {activeQ.options.map((opt, idx) => {
                  const isSelected = answers[activeQ.id] === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [activeQ.id]: idx }))}
                      className={`w-full text-left p-4 rounded-xl border-2 transition flex items-start gap-3 ${
                        isSelected
                          ? 'border-navy-900 bg-navy-50 shadow-sm'
                          : 'border-slate-200 bg-white hover:border-gold-400'
                      }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 ${
                          isSelected ? 'bg-navy-900 text-gold-400' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span className="text-sm sm:text-[15px] text-slate-800 font-medium leading-relaxed">
                        {opt}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Navigation Buttons */}
              <div className="mt-8 pt-6 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  disabled={currentIdx === 0}
                  className="btn-outline"
                >
                  <ArrowLeft className="w-4 h-4" /> Previous
                </button>

                <div className="flex gap-2">
                  {currentIdx < questions.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                      className="btn-primary"
                    >
                      Next Question <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={submitQuiz}
                      disabled={submitting}
                      className="btn-gold px-6"
                    >
                      {submitting ? 'Grading...' : examMode ? 'Submit Examination' : 'Finish & View Score'}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Question Palette */}
            <div className="card p-4">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2.5">Quick Jump</p>
              <div className="flex flex-wrap gap-1.5">
                {questions.map((q, i) => {
                  const answered = answers[q.id] !== undefined;
                  const active = i === currentIdx;
                  return (
                    <button
                      key={q.id}
                      onClick={() => setCurrentIdx(i)}
                      className={`w-8 h-8 rounded-lg text-xs font-bold transition ${
                        active
                          ? 'bg-navy-900 text-gold-400 ring-2 ring-gold-500'
                          : answered
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {i + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* RESULTS PHASE */}
        {!loading && phase === 'results' && result && (
          <div className="space-y-6 animate-fade-up">
            <div className="card p-8 text-center bg-navy-900 text-white relative overflow-hidden">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(200,162,77,0.28),transparent_65%)]" />
              <div className="relative">
                <div className="w-16 h-16 rounded-full bg-gold-500 text-navy-950 flex items-center justify-center mx-auto mb-4 shadow-gold">
                  {result.passed ? <Award className="w-8 h-8" /> : <RotateCcw className="w-8 h-8" />}
                </div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">
                  {result.passed ? 'Assessment Passed' : 'Keep Practicing'}
                </p>
                <h2 className="font-display text-4xl font-bold mt-2">
                  {result.score_percent}%
                </h2>
                <p className="text-slate-300 mt-2">
                  You answered <strong className="text-white">{result.correct_answers}</strong> out of{' '}
                  <strong className="text-white">{result.total_questions}</strong> correctly in{' '}
                  <strong className="text-white">{formatTime(result.duration_seconds)}</strong>.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <button onClick={() => setPhase('setup')} className="btn-gold">
                    <RotateCcw className="w-4 h-4" /> Take Another Attempt
                  </button>
                  <Link to={user ? '/certificates' : '/auth'} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-500 text-white hover:border-gold-400 text-sm font-medium transition">
                    {user ? 'Check Certificate Eligibility' : 'Sign In to Save Scores'}
                  </Link>
                </div>
              </div>
            </div>

            {/* Detailed Explanations Review */}
            <div className="space-y-4">
              <h3 className="font-display text-2xl font-bold text-navy-900">Detailed Legal Review</h3>
              {result.review.map((item, idx) => (
                <div key={item.question_id} className="card p-6 border-l-4" style={{ borderLeftColor: item.is_correct ? '#10B981' : '#EF4444' }}>
                  <div className="flex items-start gap-3">
                    {item.is_correct ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 mt-0.5 shrink-0" />
                    ) : (
                      <XCircle className="w-5 h-5 text-rose-600 mt-0.5 shrink-0" />
                    )}
                    <div className="flex-1">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                        Q{idx + 1} • {item.category} {item.legal_ref ? `• ${item.legal_ref}` : ''}
                      </p>
                      <p className="font-semibold text-navy-900 mb-3">{item.question}</p>
                      <div className="grid sm:grid-cols-2 gap-2 text-xs mb-3">
                        <div className={`p-2.5 rounded-lg ${item.is_correct ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'}`}>
                          <strong>Your Answer:</strong>{' '}
                          {item.selected_index >= 0 ? item.options[item.selected_index] : 'Not answered'}
                        </div>
                        <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-900 border border-emerald-200">
                          <strong>Correct Answer:</strong> {item.options[item.correct_index]}
                        </div>
                      </div>
                      <p className="text-sm text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-lg">
                        <strong className="text-navy-900">Explanation:</strong> {item.explanation}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
