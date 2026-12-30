import React, { useState, useEffect } from 'react';
import { User, Lock, History, CheckCircle2, Save } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PageHeader, LoadingState } from '../components/UI';

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const { showToast } = useToast();

  const [profile, setProfile] = useState({
    full_name: user?.full_name || '',
    city: user?.city || '',
    occupation: user?.occupation || '',
    bio: user?.bio || '',
  });
  const [passwords, setPasswords] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [attempts, setAttempts] = useState([]);
  const [loadingHist, setLoadingHist] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    setProfile({
      full_name: user?.full_name || '',
      city: user?.city || '',
      occupation: user?.occupation || '',
      bio: user?.bio || '',
    });
  }, [user]);

  useEffect(() => {
    apiFetch('/api/learning/quiz/history')
      .then((d) => setAttempts(d.attempts || []))
      .catch(() => {})
      .finally(() => setLoadingHist(false));
  }, []);

  const saveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await apiFetch('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify(profile),
      });
      updateUser(res.user);
      showToast('Profile updated successfully.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (passwords.new_password !== passwords.confirm_password) {
      showToast('New passwords do not match.', 'error');
      return;
    }
    setSavingPw(true);
    try {
      const res = await apiFetch('/api/auth/change-password', {
        method: 'PUT',
        body: JSON.stringify({
          current_password: passwords.current_password,
          new_password: passwords.new_password,
        }),
      });
      showToast(res.message, 'success');
      setPasswords({ current_password: '', new_password: '', confirm_password: '' });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Account Settings"
        title="User Profile"
        subtitle="Manage your personal information, password, and view your complete quiz & examination record."
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Profile Summary Card */}
          <div className="lg:col-span-4 card p-6 text-center h-fit">
            <div className="w-20 h-20 rounded-full bg-navy-900 text-gold-400 font-display text-3xl font-bold flex items-center justify-center mx-auto border-4 border-gold-500/40">
              {user?.avatar_initials || 'PH'}
            </div>
            <h2 className="font-display text-xl font-bold text-navy-900 mt-4">{user?.full_name}</h2>
            <p className="text-xs text-slate-500 mt-0.5">{user?.email}</p>
            <span className="inline-block mt-3 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider bg-gold-100 text-gold-700">
              {user?.role === 'admin' ? 'Administrator' : 'Learner'}
            </span>
            {user?.city && <p className="text-xs text-slate-600 mt-4">📍 {user.city}</p>}
            {user?.occupation && <p className="text-xs text-slate-600 mt-1">{user.occupation}</p>}
            <p className="text-[11px] text-slate-400 mt-4">
              Member since {String(user?.created_at || '').slice(0, 10)}
            </p>
          </div>

          {/* Edit Forms */}
          <div className="lg:col-span-8 space-y-6">
            <form onSubmit={saveProfile} className="card p-6 space-y-4">
              <h3 className="font-display text-xl font-bold text-navy-900 flex items-center gap-2">
                <User className="w-5 h-5 text-gold-600" /> Personal Details
              </h3>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-navy-900 mb-1">Full Name *</label>
                  <input
                    required
                    value={profile.full_name}
                    onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-navy-900 mb-1">City</label>
                  <input
                    value={profile.city}
                    onChange={(e) => setProfile({ ...profile, city: e.target.value })}
                    className="input-field"
                    placeholder="e.g., Mumbai"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-navy-900 mb-1">Occupation / Course</label>
                <input
                  value={profile.occupation}
                  onChange={(e) => setProfile({ ...profile, occupation: e.target.value })}
                  className="input-field"
                  placeholder="e.g., Photography Enthusiast / Law Student"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-navy-900 mb-1">Short Bio</label>
                <textarea
                  rows={3}
                  value={profile.bio}
                  onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                  className="input-field"
                  placeholder="Share your photography interests..."
                />
              </div>
              <button type="submit" disabled={savingProfile} className="btn-primary">
                <Save className="w-4 h-4" /> {savingProfile ? 'Saving...' : 'Save Changes'}
              </button>
            </form>

            <form onSubmit={changePassword} className="card p-6 space-y-4">
              <h3 className="font-display text-xl font-bold text-navy-900 flex items-center gap-2">
                <Lock className="w-5 h-5 text-gold-600" /> Change Password
              </h3>
              <div>
                <label className="block text-xs font-semibold text-navy-900 mb-1">Current Password *</label>
                <input
                  type="password"
                  required
                  value={passwords.current_password}
                  onChange={(e) => setPasswords({ ...passwords, current_password: e.target.value })}
                  className="input-field"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-navy-900 mb-1">New Password *</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={passwords.new_password}
                    onChange={(e) => setPasswords({ ...passwords, new_password: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-navy-900 mb-1">Confirm New Password *</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={passwords.confirm_password}
                    onChange={(e) => setPasswords({ ...passwords, confirm_password: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>
              <button type="submit" disabled={savingPw} className="btn-outline">
                {savingPw ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          </div>
        </div>

        {/* Full Quiz Results History */}
        <div className="card p-6">
          <h3 className="font-display text-xl font-bold text-navy-900 flex items-center gap-2 mb-4">
            <History className="w-5 h-5 text-gold-600" /> Stored Quiz & Exam Results
          </h3>
          {loadingHist ? (
            <LoadingState />
          ) : attempts.length === 0 ? (
            <p className="text-sm text-slate-500">No saved quiz or practice exam attempts yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-xs uppercase text-slate-500">
                    <th className="py-2 pr-3">Assessment</th>
                    <th className="py-2 pr-3">Difficulty</th>
                    <th className="py-2 pr-3">Score</th>
                    <th className="py-2 pr-3">Time</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {attempts.map((a) => (
                    <tr key={a.id}>
                      <td className="py-2.5 pr-3 font-medium text-navy-900 capitalize">{a.mode}</td>
                      <td className="py-2.5 pr-3 capitalize text-slate-600">{a.difficulty}</td>
                      <td className="py-2.5 pr-3 font-semibold">{a.correct_answers}/{a.total_questions} ({a.score_percent}%)</td>
                      <td className="py-2.5 pr-3 text-slate-500">{Math.floor(a.duration_seconds / 60)}m {a.duration_seconds % 60}s</td>
                      <td className="py-2.5 pr-3">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${a.passed ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                          {a.passed && <CheckCircle2 className="w-3 h-3" />}
                          {a.passed ? 'Passed' : 'Review'}
                        </span>
                      </td>
                      <td className="py-2.5 text-xs text-slate-500">{String(a.created_at).slice(0, 16)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
