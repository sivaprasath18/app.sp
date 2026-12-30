import React, { useEffect, useState, useCallback } from 'react';
import {
  BarChart3,
  Users,
  BookOpen,
  Scale,
  Brain,
  FileDown,
  MessageSquare,
  Megaphone,
  Trash2,
  Plus,
  Database,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import { apiFetch } from '../api/client';
import { useToast } from '../context/ToastContext';
import { PageHeader, LoadingState, ErrorState } from '../components/UI';

const COLORS = ['#0B1F3A', '#C8A24D', '#1E3F6F', '#475569', '#A68232'];

export default function AdminPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState('analytics');
  const [analytics, setAnalytics] = useState(null);
  const [users, setUsers] = useState([]);
  const [lessons, setLessons] = useState([]);
  const [refs, setRefs] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [resources, setResources] = useState([]);
  const [messages, setMessages] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Quick Add Forms
  const [newLesson, setNewLesson] = useState({ title: '', category: 'awareness', difficulty: 'beginner', summary: '', content: '', legal_basis: '' });
  const [newRef, setNewRef] = useState({ title: '', ref_type: 'Statute', citation: '', year: 2026, category: 'Privacy', summary: '', source_name: 'India Code', source_url: 'https://www.indiacode.nic.in/' });
  const [newQuiz, setNewQuiz] = useState({ question: '', optA: '', optB: '', optC: '', optD: '', correct_index: 0, explanation: '', difficulty: 'beginner', category: 'Public Places', legal_ref: '' });
  const [newAnn, setNewAnn] = useState({ title: '', message: '', severity: 'info' });
  const [newRes, setNewRes] = useState({ title: '', description: '', category: 'Field Guide', body: '' });

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [an, us, ls, rf, qz, rs, ms, am] = await Promise.all([
        apiFetch('/api/admin/analytics'),
        apiFetch('/api/admin/users'),
        apiFetch('/api/admin/lessons'),
        apiFetch('/api/admin/legal-references'),
        apiFetch('/api/admin/quiz-questions'),
        apiFetch('/api/admin/resources'),
        apiFetch('/api/admin/messages'),
        apiFetch('/api/admin/announcements'),
      ]);
      setAnalytics(an);
      setUsers(us.users || []);
      setLessons(ls.lessons || []);
      setRefs(rf.references || []);
      setQuestions(qz.questions || []);
      setResources(rs.resources || []);
      setMessages(ms.messages || []);
      setAnnouncements(am.announcements || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const toggleUserRole = async (u) => {
    try {
      const role = u.role === 'admin' ? 'user' : 'admin';
      await apiFetch(`/api/admin/users/${u.id}`, { method: 'PUT', body: JSON.stringify({ role, is_active: u.is_active }) });
      showToast(`Updated ${u.full_name} to ${role}.`, 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const toggleUserActive = async (u) => {
    try {
      await apiFetch(`/api/admin/users/${u.id}`, { method: 'PUT', body: JSON.stringify({ role: u.role, is_active: !u.is_active }) });
      showToast(`Account ${!u.is_active ? 'activated' : 'deactivated'}.`, 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const addLesson = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/lessons', { method: 'POST', body: JSON.stringify(newLesson) });
      showToast('Lesson published!', 'success');
      setNewLesson({ title: '', category: 'awareness', difficulty: 'beginner', summary: '', content: '', legal_basis: '' });
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const addRef = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/legal-references', { method: 'POST', body: JSON.stringify(newRef) });
      showToast('Legal reference added!', 'success');
      setNewRef({ title: '', ref_type: 'Statute', citation: '', year: 2026, category: 'Privacy', summary: '', source_name: 'India Code', source_url: 'https://www.indiacode.nic.in/' });
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const addQuiz = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/quiz-questions', {
        method: 'POST',
        body: JSON.stringify({
          question: newQuiz.question,
          options: [newQuiz.optA, newQuiz.optB, newQuiz.optC, newQuiz.optD].filter(Boolean),
          correct_index: Number(newQuiz.correct_index),
          explanation: newQuiz.explanation,
          difficulty: newQuiz.difficulty,
          category: newQuiz.category,
          legal_ref: newQuiz.legal_ref,
        }),
      });
      showToast('Quiz question added!', 'success');
      setNewQuiz({ question: '', optA: '', optB: '', optC: '', optD: '', correct_index: 0, explanation: '', difficulty: 'beginner', category: 'Public Places', legal_ref: '' });
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const addAnnouncement = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/announcements', { method: 'POST', body: JSON.stringify(newAnn) });
      showToast('Announcement published!', 'success');
      setNewAnn({ title: '', message: '', severity: 'info' });
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const addResource = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/resources', { method: 'POST', body: JSON.stringify(newRes) });
      showToast('PDF resource created!', 'success');
      setNewRes({ title: '', description: '', category: 'Field Guide', body: '' });
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const deleteItem = async (path, label) => {
    if (!window.confirm(`Delete this ${label}?`)) return;
    try {
      await apiFetch(path, { method: 'DELETE' });
      showToast(`${label} deleted.`, 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const updateMessageStatus = async (id, status) => {
    try {
      await apiFetch(`/api/admin/messages/${id}`, { method: 'PUT', body: JSON.stringify({ status }) });
      showToast('Message status updated.', 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const tabs = [
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'users', label: `Users (${users.length})`, icon: Users },
    { id: 'lessons', label: `Lessons (${lessons.length})`, icon: BookOpen },
    { id: 'legal', label: `Legal Refs (${refs.length})`, icon: Scale },
    { id: 'quizzes', label: `Quizzes (${questions.length})`, icon: Brain },
    { id: 'resources', label: `PDFs (${resources.length})`, icon: FileDown },
    { id: 'messages', label: `Feedback (${messages.length})`, icon: MessageSquare },
    { id: 'announcements', label: `Announcements (${announcements.length})`, icon: Megaphone },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Administration & RBAC"
        title="Admin Control Dashboard"
        subtitle="Manage users, educational modules, legal references, quiz questions, downloadable PDFs, learner feedback, and platform announcements."
        actions={
          analytics && (
            <span className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-navy-800 border border-gold-500/40 text-xs text-gold-300 font-semibold">
              <Database className="w-4 h-4" /> DB: {analytics.db_client.toUpperCase()}
            </span>
          )
        }
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border transition ${
                tab === t.id ? 'bg-navy-900 text-gold-400 border-navy-900' : 'bg-white text-slate-600 border-slate-200 hover:border-navy-800'
              }`}
            >
              <t.icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          ))}
        </div>

        {loading && <LoadingState />}
        {error && <ErrorState message={error} onRetry={loadAll} />}

        {/* ANALYTICS */}
        {!loading && !error && tab === 'analytics' && analytics && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Registered Users', val: analytics.totals.users },
                { label: 'Published Lessons', val: analytics.totals.lessons },
                { label: 'Quiz Attempts', val: analytics.totals.quiz_attempts },
                { label: 'Avg. Quiz Score', val: `${analytics.totals.avg_quiz_score}%` },
                { label: 'Legal References', val: analytics.totals.legal_references },
                { label: 'Quiz Questions', val: analytics.totals.quiz_questions },
                { label: 'PDF Downloads', val: analytics.totals.pdf_downloads },
                { label: 'Certificates Issued', val: analytics.totals.certificates_issued },
              ].map((s) => (
                <div key={s.label} className="card p-5 border-t-4 border-t-gold-500">
                  <p className="font-display text-3xl font-bold text-navy-900">{s.val}</p>
                  <p className="text-xs font-medium text-slate-500 mt-1">{s.label}</p>
                </div>
              ))}
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              <div className="card p-6">
                <h3 className="font-display text-xl font-bold text-navy-900 mb-4">Quiz Bank by Difficulty</h3>
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={analytics.difficulty_breakdown} dataKey="count" nameKey="difficulty" cx="50%" cy="50%" outerRadius={80} label>
                        {analytics.difficulty_breakdown.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="card p-6">
                <h3 className="font-display text-xl font-bold text-navy-900 mb-4">Lesson Categories</h3>
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.category_breakdown}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="category" tick={{ fontSize: 12 }} />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#0B1F3A" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* USERS */}
        {!loading && !error && tab === 'users' && (
          <div className="card p-6 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs uppercase text-slate-500">
                  <th className="py-2 pr-3">Name</th>
                  <th className="py-2 pr-3">Email</th>
                  <th className="py-2 pr-3">Role</th>
                  <th className="py-2 pr-3">Progress</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 pr-3 font-semibold text-navy-900">{u.full_name}</td>
                    <td className="py-3 pr-3 text-slate-600">{u.email}</td>
                    <td className="py-3 pr-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${u.role === 'admin' ? 'bg-gold-100 text-gold-700' : 'bg-navy-50 text-navy-800'}`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3 pr-3 text-xs text-slate-600">{u.lessons_done} lessons • {u.quiz_count} quizzes</td>
                    <td className="py-3 pr-3">
                      <span className={`text-xs font-semibold ${u.is_active ? 'text-emerald-700' : 'text-rose-600'}`}>
                        {u.is_active ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td className="py-3 flex gap-2">
                      <button onClick={() => toggleUserRole(u)} className="text-xs px-2.5 py-1 rounded border border-slate-300 hover:border-navy-900">
                        Switch Role
                      </button>
                      <button onClick={() => toggleUserActive(u)} className="text-xs px-2.5 py-1 rounded border border-slate-300 hover:border-rose-500 text-rose-700">
                        {u.is_active ? 'Disable' : 'Enable'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* LESSONS */}
        {!loading && !error && tab === 'lessons' && (
          <div className="space-y-6">
            <form onSubmit={addLesson} className="card p-6 space-y-3">
              <h3 className="font-semibold text-navy-900 flex items-center gap-2"><Plus className="w-4 h-4 text-gold-600" /> Add New Lesson</h3>
              <div className="grid sm:grid-cols-3 gap-3">
                <input required placeholder="Lesson title" value={newLesson.title} onChange={(e) => setNewLesson({ ...newLesson, title: e.target.value })} className="input-field" />
                <select value={newLesson.category} onChange={(e) => setNewLesson({ ...newLesson, category: e.target.value })} className="input-field">
                  <option value="awareness">awareness</option>
                  <option value="legal">legal</option>
                  <option value="situations">situations</option>
                </select>
                <select value={newLesson.difficulty} onChange={(e) => setNewLesson({ ...newLesson, difficulty: e.target.value })} className="input-field">
                  <option value="beginner">beginner</option>
                  <option value="intermediate">intermediate</option>
                  <option value="advanced">advanced</option>
                </select>
              </div>
              <input placeholder="Legal basis (e.g., Article 21, BNS s.77)" value={newLesson.legal_basis} onChange={(e) => setNewLesson({ ...newLesson, legal_basis: e.target.value })} className="input-field" />
              <input required placeholder="Short summary" value={newLesson.summary} onChange={(e) => setNewLesson({ ...newLesson, summary: e.target.value })} className="input-field" />
              <textarea required rows={3} placeholder="Lesson full content..." value={newLesson.content} onChange={(e) => setNewLesson({ ...newLesson, content: e.target.value })} className="input-field" />
              <button type="submit" className="btn-primary text-xs">Publish Lesson</button>
            </form>

            <div className="card p-6 space-y-3">
              {lessons.map((l) => (
                <div key={l.id} className="flex items-center justify-between gap-3 py-2.5 border-b border-slate-100 last:border-0">
                  <div>
                    <p className="font-semibold text-sm text-navy-900">{l.title}</p>
                    <p className="text-xs text-slate-500">{l.category} • {l.difficulty} • {l.legal_basis}</p>
                  </div>
                  <button onClick={() => deleteItem(`/api/admin/lessons/${l.id}`, 'lesson')} className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* LEGAL REFERENCES */}
        {!loading && !error && tab === 'legal' && (
          <div className="space-y-6">
            <form onSubmit={addRef} className="card p-6 space-y-3">
              <h3 className="font-semibold text-navy-900 flex items-center gap-2"><Plus className="w-4 h-4 text-gold-600" /> Add Legal Reference</h3>
              <div className="grid sm:grid-cols-3 gap-3">
                <input required placeholder="Title" value={newRef.title} onChange={(e) => setNewRef({ ...newRef, title: e.target.value })} className="input-field" />
                <select value={newRef.ref_type} onChange={(e) => setNewRef({ ...newRef, ref_type: e.target.value })} className="input-field">
                  <option>Constitution</option><option>Statute</option><option>Judgment</option><option>Circular</option><option>Rules</option>
                </select>
                <input required placeholder="Citation" value={newRef.citation} onChange={(e) => setNewRef({ ...newRef, citation: e.target.value })} className="input-field" />
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <input required placeholder="Official source name" value={newRef.source_name} onChange={(e) => setNewRef({ ...newRef, source_name: e.target.value })} className="input-field" />
                <input required type="url" placeholder="https://www.indiacode.nic.in/" value={newRef.source_url} onChange={(e) => setNewRef({ ...newRef, source_url: e.target.value })} className="input-field" />
              </div>
              <textarea required rows={2} placeholder="Summary..." value={newRef.summary} onChange={(e) => setNewRef({ ...newRef, summary: e.target.value })} className="input-field" />
              <button type="submit" className="btn-primary text-xs">Add Reference</button>
            </form>

            <div className="card p-6 space-y-3">
              {refs.map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-3 py-2.5 border-b border-slate-100 last:border-0">
                  <div>
                    <p className="font-semibold text-sm text-navy-900">{r.title}</p>
                    <p className="text-xs text-slate-500">{r.ref_type} • {r.citation}</p>
                  </div>
                  <button onClick={() => deleteItem(`/api/admin/legal-references/${r.id}`, 'legal reference')} className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* QUIZZES */}
        {!loading && !error && tab === 'quizzes' && (
          <div className="space-y-6">
            <form onSubmit={addQuiz} className="card p-6 space-y-3">
              <h3 className="font-semibold text-navy-900 flex items-center gap-2"><Plus className="w-4 h-4 text-gold-600" /> Add Quiz Question</h3>
              <input required placeholder="Question text" value={newQuiz.question} onChange={(e) => setNewQuiz({ ...newQuiz, question: e.target.value })} className="input-field" />
              <div className="grid sm:grid-cols-2 gap-3">
                <input required placeholder="Option A" value={newQuiz.optA} onChange={(e) => setNewQuiz({ ...newQuiz, optA: e.target.value })} className="input-field" />
                <input required placeholder="Option B" value={newQuiz.optB} onChange={(e) => setNewQuiz({ ...newQuiz, optB: e.target.value })} className="input-field" />
                <input placeholder="Option C" value={newQuiz.optC} onChange={(e) => setNewQuiz({ ...newQuiz, optC: e.target.value })} className="input-field" />
                <input placeholder="Option D" value={newQuiz.optD} onChange={(e) => setNewQuiz({ ...newQuiz, optD: e.target.value })} className="input-field" />
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                <select value={newQuiz.correct_index} onChange={(e) => setNewQuiz({ ...newQuiz, correct_index: e.target.value })} className="input-field">
                  <option value={0}>Correct: A</option><option value={1}>Correct: B</option><option value={2}>Correct: C</option><option value={3}>Correct: D</option>
                </select>
                <select value={newQuiz.difficulty} onChange={(e) => setNewQuiz({ ...newQuiz, difficulty: e.target.value })} className="input-field">
                  <option value="beginner">beginner</option><option value="intermediate">intermediate</option><option value="advanced">advanced</option>
                </select>
                <input placeholder="Legal ref (e.g., BNS s.77)" value={newQuiz.legal_ref} onChange={(e) => setNewQuiz({ ...newQuiz, legal_ref: e.target.value })} className="input-field" />
              </div>
              <textarea required rows={2} placeholder="Explanation..." value={newQuiz.explanation} onChange={(e) => setNewQuiz({ ...newQuiz, explanation: e.target.value })} className="input-field" />
              <button type="submit" className="btn-primary text-xs">Add Question</button>
            </form>

            <div className="card p-6 space-y-3">
              {questions.map((q) => (
                <div key={q.id} className="flex items-start justify-between gap-3 py-2.5 border-b border-slate-100 last:border-0">
                  <div>
                    <p className="font-semibold text-sm text-navy-900">{q.question}</p>
                    <p className="text-xs text-slate-500">{q.difficulty} • {q.category} • {q.legal_ref}</p>
                  </div>
                  <button onClick={() => deleteItem(`/api/admin/quiz-questions/${q.id}`, 'quiz question')} className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg shrink-0">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* RESOURCES */}
        {!loading && !error && tab === 'resources' && (
          <div className="space-y-6">
            <form onSubmit={addResource} className="card p-6 space-y-3">
              <h3 className="font-semibold text-navy-900 flex items-center gap-2"><Plus className="w-4 h-4 text-gold-600" /> Add PDF Resource</h3>
              <div className="grid sm:grid-cols-2 gap-3">
                <input required placeholder="Resource title" value={newRes.title} onChange={(e) => setNewRes({ ...newRes, title: e.target.value })} className="input-field" />
                <input placeholder="Category" value={newRes.category} onChange={(e) => setNewRes({ ...newRes, category: e.target.value })} className="input-field" />
              </div>
              <input required placeholder="Short description" value={newRes.description} onChange={(e) => setNewRes({ ...newRes, description: e.target.value })} className="input-field" />
              <textarea required rows={3} placeholder="PDF main content..." value={newRes.body} onChange={(e) => setNewRes({ ...newRes, body: e.target.value })} className="input-field" />
              <button type="submit" className="btn-primary text-xs">Create PDF Resource</button>
            </form>

            <div className="card p-6 space-y-3">
              {resources.map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-3 py-2.5 border-b border-slate-100 last:border-0">
                  <div>
                    <p className="font-semibold text-sm text-navy-900">{r.title}</p>
                    <p className="text-xs text-slate-500">{r.category} • {r.download_count} downloads</p>
                  </div>
                  <button onClick={() => deleteItem(`/api/admin/resources/${r.id}`, 'resource')} className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* MESSAGES */}
        {!loading && !error && tab === 'messages' && (
          <div className="space-y-3">
            {messages.map((m) => (
              <div key={m.id} className="card p-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-navy-900">{m.subject}</p>
                    <p className="text-xs text-slate-500">{m.name} ({m.email}) • {m.msg_type} • {m.rating ? `${m.rating}/5 ★` : ''}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={m.status}
                      onChange={(e) => updateMessageStatus(m.id, e.target.value)}
                      className="text-xs rounded-lg border border-slate-300 px-2.5 py-1.5"
                    >
                      <option value="open">Open</option>
                      <option value="reviewed">Reviewed</option>
                      <option value="resolved">Resolved</option>
                    </select>
                    <button onClick={() => deleteItem(`/api/admin/messages/${m.id}`, 'message')} className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">{m.message}</p>
              </div>
            ))}
          </div>
        )}

        {/* ANNOUNCEMENTS */}
        {!loading && !error && tab === 'announcements' && (
          <div className="space-y-6">
            <form onSubmit={addAnnouncement} className="card p-6 space-y-3">
              <h3 className="font-semibold text-navy-900 flex items-center gap-2"><Plus className="w-4 h-4 text-gold-600" /> Publish Announcement</h3>
              <div className="grid sm:grid-cols-3 gap-3">
                <input required placeholder="Announcement title" value={newAnn.title} onChange={(e) => setNewAnn({ ...newAnn, title: e.target.value })} className="input-field sm:col-span-2" />
                <select value={newAnn.severity} onChange={(e) => setNewAnn({ ...newAnn, severity: e.target.value })} className="input-field">
                  <option value="info">Info</option><option value="success">Success</option><option value="warning">Warning</option>
                </select>
              </div>
              <textarea required rows={2} placeholder="Message displayed at top banner..." value={newAnn.message} onChange={(e) => setNewAnn({ ...newAnn, message: e.target.value })} className="input-field" />
              <button type="submit" className="btn-primary text-xs">Publish</button>
            </form>

            <div className="card p-6 space-y-3">
              {announcements.map((a) => (
                <div key={a.id} className="flex items-start justify-between gap-3 py-2.5 border-b border-slate-100 last:border-0">
                  <div>
                    <p className="font-semibold text-sm text-navy-900">{a.title}</p>
                    <p className="text-xs text-slate-500">{a.message}</p>
                  </div>
                  <button onClick={() => deleteItem(`/api/admin/announcements/${a.id}`, 'announcement')} className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
