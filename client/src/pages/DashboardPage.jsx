import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Brain,
  GitBranch,
  Layers,
  Award,
  Bookmark,
  History,
  Trophy,
  ArrowRight,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { PageHeader, LoadingState, ErrorState, ProgressBar } from '../components/UI';

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const d = await apiFetch('/api/learning/dashboard');
      setData(d);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading) return <LoadingState message="Loading your learning dashboard..." />;
  if (error) return <ErrorState message={error} onRetry={fetchDashboard} />;

  const { stats, achievements, history, recent_attempts, certificates } = data;
  const chartData = [
    { name: 'Lessons', pct: stats.lessons_percent },
    { name: 'Scenarios', pct: stats.scenarios_percent },
    { name: 'Flashcards', pct: stats.flashcards_percent },
    { name: 'Best Quiz', pct: Math.round(stats.best_quiz_score) },
    { name: 'Best Exam', pct: Math.round(stats.best_exam_score) },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Learner Dashboard"
        title={`Welcome, ${user?.full_name?.split(' ')[0] || 'Learner'}`}
        subtitle="Track your public photography legal literacy progress, scores, unlocked achievements, and certificate eligibility."
        actions={
          <>
            <Link to="/awareness" className="btn-gold">
              <BookOpen className="w-4 h-4" /> Continue Learning
            </Link>
            <Link to="/practice-exam" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-navy-600 text-white hover:border-gold-400 text-sm font-medium transition">
              <Clock className="w-4 h-4" /> Take Timed Exam
            </Link>
          </>
        }
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {/* Overall Progress Hero Card */}
        <div className="card p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 border-l-4 border-l-gold-500">
          <div className="flex-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-gold-600">Overall Course Progress</p>
            <div className="flex items-baseline gap-3 mt-1">
              <span className="font-display text-4xl font-bold text-navy-900">{stats.overall_percent}%</span>
              <span className="text-sm text-slate-500">
                {stats.lessons_completed}/{stats.total_lessons} lessons • {stats.scenarios_completed}/{stats.total_scenarios} scenarios • {stats.flashcards_mastered}/{stats.total_flashcards} flashcards
              </span>
            </div>
            <ProgressBar value={stats.overall_percent} className="mt-4 max-w-xl" />
          </div>

          <div className="shrink-0">
            {stats.certificate_eligible || certificates.length > 0 ? (
              <Link to="/certificates" className="btn-gold">
                <Award className="w-4 h-4" />
                {certificates.length > 0 ? 'View My Certificate' : 'Claim Certificate'}
              </Link>
            ) : (
              <div className="rounded-xl bg-navy-50 border border-navy-100 px-4 py-3 text-xs text-navy-900 max-w-xs">
                <p className="font-semibold mb-1">Certificate Unlock Target</p>
                <p className="text-slate-600">
                  Complete at least 4 lessons ({stats.lessons_completed}/4) and score 60%+ in a quiz/exam (best: {stats.best_quiz_score}%).
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Stat Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { icon: BookOpen, label: 'Lessons Completed', val: `${stats.lessons_completed} / ${stats.total_lessons}`, sub: `${stats.lessons_percent}% done`, to: '/awareness' },
            { icon: Brain, label: 'Average Quiz Score', val: `${stats.avg_quiz_score}%`, sub: `${stats.quiz_attempts} attempts`, to: '/quiz' },
            { icon: GitBranch, label: 'Scenarios Solved', val: `${stats.scenarios_completed} / ${stats.total_scenarios}`, sub: `${stats.scenarios_percent}% explored`, to: '/scenarios' },
            { icon: Layers, label: 'Flashcards Mastered', val: `${stats.flashcards_mastered} / ${stats.total_flashcards}`, sub: `${stats.bookmarks_count} saved bookmarks`, to: '/flashcards' },
          ].map((c) => (
            <Link key={c.label} to={c.to} className="card p-5 hover:border-gold-400 hover:-translate-y-0.5 transition">
              <div className="w-10 h-10 rounded-xl bg-navy-50 text-navy-800 flex items-center justify-center mb-3">
                <c.icon className="w-5 h-5" />
              </div>
              <p className="text-2xl font-bold text-navy-900">{c.val}</p>
              <p className="text-xs font-semibold text-slate-600 mt-0.5">{c.label}</p>
              <p className="text-[11px] text-gold-700 font-medium mt-1">{c.sub}</p>
            </Link>
          ))}
        </div>

        {/* Chart + Achievements */}
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 card p-6">
            <h2 className="font-display text-xl font-bold text-navy-900 mb-1">Performance Breakdown</h2>
            <p className="text-xs text-slate-500 mb-5">Completion percentages and peak assessment scores</p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#334155' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip
                    formatter={(v) => [`${v}%`, 'Progress / Score']}
                    contentStyle={{ borderRadius: '10px', borderColor: '#E2E8F0', fontSize: '12px' }}
                  />
                  <Bar dataKey="pct" fill="#0B1F3A" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-5 card p-6 flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-xl font-bold text-navy-900">Achievements</h2>
              <span className="text-xs font-semibold text-gold-700 bg-gold-100 px-2.5 py-0.5 rounded-full">
                {achievements.length} Unlocked
              </span>
            </div>
            {achievements.length === 0 ? (
              <p className="text-sm text-slate-500">Complete lessons and quizzes to unlock badges.</p>
            ) : (
              <div className="space-y-3 overflow-y-auto max-h-64 pr-1">
                {achievements.map((a) => (
                  <div key={a.badge_key} className="flex items-start gap-3 p-3 rounded-xl bg-gold-50 border border-gold-200/70">
                    <div className="w-9 h-9 rounded-lg bg-gold-500 text-navy-950 flex items-center justify-center shrink-0">
                      <Trophy className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-navy-900">{a.badge_title}</p>
                      <p className="text-xs text-slate-600">{a.badge_description}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recent Quiz Attempts + Activity History */}
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-xl font-bold text-navy-900">Recent Quizzes & Exams</h2>
              <Link to="/quiz" className="text-xs font-semibold text-gold-700 hover:underline flex items-center gap-1">
                New Quiz <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            {recent_attempts.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-sm text-slate-500 mb-3">You haven't taken a quiz or practice exam yet.</p>
                <Link to="/quiz" className="btn-primary text-xs py-2">Start Your First Quiz</Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-left text-xs uppercase text-slate-500">
                      <th className="py-2 pr-3">Type</th>
                      <th className="py-2 pr-3">Level</th>
                      <th className="py-2 pr-3">Score</th>
                      <th className="py-2 pr-3">Result</th>
                      <th className="py-2">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recent_attempts.map((att) => (
                      <tr key={att.id}>
                        <td className="py-2.5 pr-3 font-medium text-navy-900 capitalize">{att.mode}</td>
                        <td className="py-2.5 pr-3 capitalize text-slate-600">{att.difficulty}</td>
                        <td className="py-2.5 pr-3 font-semibold text-navy-900">
                          {att.correct_answers}/{att.total_questions} ({att.score_percent}%)
                        </td>
                        <td className="py-2.5 pr-3">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${att.passed ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                            {att.passed ? 'Passed' : 'Review'}
                          </span>
                        </td>
                        <td className="py-2.5 text-xs text-slate-500">{String(att.created_at).slice(0, 10)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-xl font-bold text-navy-900 flex items-center gap-2">
                <History className="w-5 h-5 text-gold-600" /> Learning History
              </h2>
              <Link to="/bookmarks" className="text-xs font-semibold text-navy-800 hover:underline flex items-center gap-1">
                <Bookmark className="w-3.5 h-3.5" /> Saved
              </Link>
            </div>
            {history.length === 0 ? (
              <p className="text-sm text-slate-500">Your learning activity will appear here.</p>
            ) : (
              <ul className="space-y-3 max-h-72 overflow-y-auto pr-1">
                {history.map((h) => (
                  <li key={h.id} className="flex items-start gap-2.5 text-sm border-b border-slate-100 pb-2.5 last:border-0">
                    <CheckCircle2 className="w-4 h-4 text-gold-500 mt-0.5 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-navy-900 truncate">{h.activity_title}</p>
                      <p className="text-xs text-slate-500">
                        {h.details ? `${h.details} • ` : ''}
                        {String(h.created_at).slice(0, 16)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
