import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Award, FileDown, CheckCircle2, ShieldCheck, Search, Lock } from 'lucide-react';
import { apiFetch, downloadWithAuth } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PageHeader, LoadingState, ProgressBar } from '../components/UI';

export default function CertificatesPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [issuing, setIssuing] = useState(false);
  const [verifyCode, setVerifyCode] = useState('');
  const [verifyResult, setVerifyResult] = useState(null);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await apiFetch('/api/learning/certificates');
      setData(res);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [user, showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const issueCertificate = async () => {
    setIssuing(true);
    try {
      const res = await apiFetch('/api/learning/certificates/issue', { method: 'POST' });
      showToast(res.message, 'success');
      await load();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setIssuing(false);
    }
  };

  const downloadCert = async (cert) => {
    try {
      await downloadWithAuth(`/api/learning/certificates/${cert.id}/download`, `${cert.certificate_code}.pdf`);
      showToast('Certificate PDF downloaded!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    if (!verifyCode.trim()) return;
    setVerifyResult(null);
    try {
      const res = await apiFetch(`/api/learning/certificates/verify/${encodeURIComponent(verifyCode.trim())}`);
      setVerifyResult(res);
    } catch (err) {
      setVerifyResult({ valid: false, error: err.message });
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Recognition"
        title="Course Completion Certificates"
        subtitle="Earn a printable, landscape navy-and-gold PDF certificate complete with a unique verification code once you complete key modules and pass an assessment."
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {!user ? (
          <div className="card p-10 text-center">
            <Lock className="w-10 h-10 text-gold-600 mx-auto mb-3" />
            <h2 className="font-display text-2xl font-bold text-navy-900">Sign In to Earn Your Certificate</h2>
            <p className="text-sm text-slate-600 mt-2 max-w-md mx-auto">
              Create a free account to track completed lessons, pass the quiz or timed practice exam, and unlock your personalized certificate.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <Link to="/auth" className="btn-primary">Log In</Link>
              <Link to="/auth?mode=register" className="btn-gold">Register Free</Link>
            </div>
          </div>
        ) : loading ? (
          <LoadingState />
        ) : data ? (
          <>
            {/* Eligibility Card */}
            <div className="card p-6 sm:p-8">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex-1 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-navy-900 text-gold-400 flex items-center justify-center">
                      <Award className="w-6 h-6" />
                    </div>
                    <div>
                      <h2 className="font-display text-2xl font-bold text-navy-900">Certificate Eligibility</h2>
                      <p className="text-xs text-slate-500">Complete both criteria below to unlock your official PDF certificate</p>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="flex items-center justify-between text-sm font-semibold text-navy-900 mb-2">
                        <span>Lessons Completed</span>
                        <span className={data.eligibility.lessons_completed >= data.eligibility.lessons_required ? 'text-emerald-700' : 'text-amber-700'}>
                          {data.eligibility.lessons_completed} / {data.eligibility.lessons_required}
                        </span>
                      </div>
                      <ProgressBar value={(data.eligibility.lessons_completed / data.eligibility.lessons_required) * 100} />
                      <Link to="/awareness" className="text-xs text-gold-700 font-medium hover:underline mt-2 inline-block">
                        Open lessons →
                      </Link>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="flex items-center justify-between text-sm font-semibold text-navy-900 mb-2">
                        <span>Best Quiz / Exam Score</span>
                        <span className={data.eligibility.best_score >= data.eligibility.score_required ? 'text-emerald-700' : 'text-amber-700'}>
                          {data.eligibility.best_score}% / {data.eligibility.score_required}%
                        </span>
                      </div>
                      <ProgressBar value={(data.eligibility.best_score / data.eligibility.score_required) * 100} />
                      <Link to="/practice-exam" className="text-xs text-gold-700 font-medium hover:underline mt-2 inline-block">
                        Take practice exam →
                      </Link>
                    </div>
                  </div>
                </div>

                <div className="shrink-0">
                  <button
                    onClick={issueCertificate}
                    disabled={!data.eligibility.eligible || issuing}
                    className="btn-gold px-6 py-3"
                  >
                    <Award className="w-4 h-4" />
                    {issuing ? 'Generating...' : data.certificates.length > 0 ? 'Refresh / Open Certificate' : 'Generate Certificate'}
                  </button>
                </div>
              </div>
            </div>

            {/* Issued Certificates Visual Preview */}
            {data.certificates.length > 0 && (
              <div className="space-y-4">
                <h3 className="font-display text-2xl font-bold text-navy-900">Your Issued Certificates</h3>
                {data.certificates.map((cert) => (
                  <div
                    key={cert.id}
                    className="rounded-3xl bg-[#FAFBFD] border-[6px] border-navy-900 p-2 shadow-elevated"
                  >
                    <div className="rounded-2xl border-2 border-gold-500 p-6 sm:p-10 text-center">
                      <span className="inline-block px-4 py-1 bg-navy-900 text-gold-400 text-[11px] font-bold uppercase tracking-[0.28em] mb-4">
                        PHOTORA Academy
                      </span>
                      <p className="text-xs uppercase tracking-[0.22em] text-navy-700 font-semibold">
                        Certificate of Completion
                      </p>
                      <p className="text-sm text-slate-500 italic mt-4">This certifies that</p>
                      <p className="font-display text-3xl sm:text-4xl font-bold text-navy-900 mt-1">
                        {cert.recipient_name}
                      </p>
                      <div className="w-40 h-[2px] bg-gold-500 mx-auto my-4" />
                      <p className="text-sm text-slate-600">has successfully completed</p>
                      <p className="font-semibold text-navy-900 text-lg mt-1">{cert.course_title}</p>

                      <div className="mt-6 flex flex-wrap justify-center gap-6 text-xs text-slate-600">
                        <span>Score: <strong className="text-navy-900">{cert.score_percent}%</strong></span>
                        <span>Modules: <strong className="text-navy-900">{cert.lessons_completed}</strong></span>
                        <span>Issued: <strong className="text-navy-900">{String(cert.issued_at).slice(0, 10)}</strong></span>
                        <span>ID: <strong className="font-mono text-navy-900">{cert.certificate_code}</strong></span>
                      </div>

                      <div className="mt-6">
                        <button onClick={() => downloadCert(cert)} className="btn-primary">
                          <FileDown className="w-4 h-4" /> Download Official PDF
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : null}

        {/* Public Verification Tool */}
        <div className="card p-6 sm:p-8">
          <div className="flex items-center gap-2.5 mb-2">
            <ShieldCheck className="w-5 h-5 text-gold-600" />
            <h3 className="font-display text-xl font-bold text-navy-900">Verify a Certificate</h3>
          </div>
          <p className="text-sm text-slate-600 mb-4">Enter a PHOTORA Certificate ID (e.g., PHOTORA-2026-XXXXXXXX) to confirm its authenticity.</p>
          <form onSubmit={handleVerify} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value)}
                placeholder="PHOTORA-2026-..."
                className="input-field pl-9 font-mono uppercase"
              />
            </div>
            <button type="submit" className="btn-primary px-6">Verify</button>
          </form>

          {verifyResult && (
            <div className={`mt-4 rounded-xl p-4 text-sm ${verifyResult.valid ? 'bg-emerald-50 border border-emerald-200 text-emerald-900' : 'bg-rose-50 border border-rose-200 text-rose-800'}`}>
              {verifyResult.valid ? (
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">Verified Authentic Certificate</p>
                    <p className="text-xs mt-1">
                      Issued to <strong>{verifyResult.certificate.recipient_name}</strong> for <strong>{verifyResult.certificate.course_title}</strong> ({verifyResult.certificate.score_percent}%) on {String(verifyResult.certificate.issued_at).slice(0, 10)}.
                    </p>
                  </div>
                </div>
              ) : (
                <p>{verifyResult.error}</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
