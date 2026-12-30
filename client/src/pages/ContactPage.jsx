import React, { useEffect, useState } from 'react';
import { Send, HelpCircle, ChevronDown, Star, Mail, Phone, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PageHeader } from '../components/UI';

export default function ContactPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [faqs, setFaqs] = useState([]);
  const [openFaq, setOpenFaq] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const [form, setForm] = useState({
    name: user?.full_name || '',
    email: user?.email || '',
    msg_type: 'feedback',
    subject: '',
    message: '',
    rating: 5,
  });

  useEffect(() => {
    apiFetch('/api/content/faqs')
      .then((d) => {
        setFaqs(d.faqs || []);
        if (d.faqs?.length) setOpenFaq(d.faqs[0].id);
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiFetch('/api/contact', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      showToast(res.message, 'success');
      setSent(true);
      setForm((prev) => ({ ...prev, subject: '', message: '', rating: 5 }));
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Support & Community"
        title="Contact, Feedback & FAQs"
        subtitle="Have a question, feedback, content suggestion, or legal-reference correction? Reach out to the PHOTORA team or browse frequently asked questions."
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid lg:grid-cols-12 gap-8">
        {/* Form Column */}
        <div className="lg:col-span-6 space-y-6">
          <div className="card p-6 sm:p-8">
            <h2 className="font-display text-2xl font-bold text-navy-900 mb-1">Send a Message</h2>
            <p className="text-sm text-slate-500 mb-6">All feedback is saved securely and reviewed in the Admin Dashboard.</p>

            {sent && (
              <div className="mb-5 rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-2.5 text-sm text-emerald-800">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <span>Thank you! Your message has been submitted successfully.</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-navy-900 mb-1">Your Name *</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="input-field"
                    placeholder="Full name"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-navy-900 mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="input-field"
                    placeholder="you@example.com"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-navy-900 mb-1">Message Type</label>
                  <select
                    value={form.msg_type}
                    onChange={(e) => setForm({ ...form, msg_type: e.target.value })}
                    className="input-field"
                  >
                    <option value="feedback">Platform Feedback</option>
                    <option value="contact">General Inquiry</option>
                    <option value="suggestion">Topic Suggestion</option>
                    <option value="correction">Legal Update / Correction</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-navy-900 mb-1">Rating</label>
                  <div className="flex items-center gap-1.5 h-[42px]">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setForm({ ...form, rating: n })}
                        className="p-1"
                        aria-label={`Rate ${n} stars`}
                      >
                        <Star className={`w-5 h-5 ${n <= form.rating ? 'fill-gold-500 text-gold-500' : 'text-slate-300'}`} />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-navy-900 mb-1">Subject *</label>
                <input
                  required
                  minLength={3}
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  className="input-field"
                  placeholder="Brief subject line"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-navy-900 mb-1">Message *</label>
                <textarea
                  required
                  minLength={10}
                  rows={5}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="input-field"
                  placeholder="Share your feedback, question, or legal reference suggestion..."
                />
              </div>

              <button type="submit" disabled={submitting} className="btn-gold w-full py-3">
                <Send className="w-4 h-4" /> {submitting ? 'Sending...' : 'Submit Feedback'}
              </button>
            </form>
          </div>

          {/* Helplines Info Card */}
          <div className="card p-6 bg-navy-900 text-white space-y-3">
            <h3 className="font-semibold text-gold-400 text-sm uppercase tracking-wider flex items-center gap-2">
              <ShieldAlert className="w-4 h-4" /> Important Indian Helplines
            </h3>
            <p className="text-xs text-slate-300 flex items-center gap-2">
              <Phone className="w-4 h-4 text-gold-400" /> Emergency Response (Police / Fire / Medical): <strong className="text-white">112</strong>
            </p>
            <p className="text-xs text-slate-300 flex items-center gap-2">
              <Phone className="w-4 h-4 text-gold-400" /> National Cyber Crime Helpline: <strong className="text-white">1930 (cybercrime.gov.in)</strong>
            </p>
            <p className="text-xs text-slate-300 flex items-center gap-2">
              <Phone className="w-4 h-4 text-gold-400" /> Childline India: <strong className="text-white">1098</strong>
            </p>
            <p className="text-xs text-slate-300 flex items-center gap-2">
              <Mail className="w-4 h-4 text-gold-400" /> Platform Contact: <strong className="text-white">awareness@photora.in</strong>
            </p>
          </div>
        </div>

        {/* FAQ Accordion Column */}
        <div className="lg:col-span-6 space-y-4">
          <div className="flex items-center gap-2.5 mb-2">
            <HelpCircle className="w-6 h-6 text-gold-600" />
            <h2 className="font-display text-2xl font-bold text-navy-900">Frequently Asked Questions</h2>
          </div>

          <div className="space-y-3">
            {faqs.map((faq) => {
              const isOpen = openFaq === faq.id;
              return (
                <div key={faq.id} className="card overflow-hidden">
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : faq.id)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-navy-50/50 transition"
                  >
                    <div>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-gold-700 block mb-0.5">
                        {faq.category}
                      </span>
                      <span className="font-semibold text-sm text-navy-900">{faq.question}</span>
                    </div>
                    <ChevronDown className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3 animate-fade-in">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
