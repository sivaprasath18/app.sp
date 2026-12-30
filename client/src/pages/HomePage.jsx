import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Camera,
  Scale,
  ShieldCheck,
  BookOpen,
  Brain,
  Clock,
  Layers,
  GitBranch,
  FileDown,
  Award,
  MapPin,
  CheckSquare,
  ArrowRight,
  Train,
  Building2,
  Landmark,
  Baby,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function HomePage() {
  const { user } = useAuth();
  const [overview, setOverview] = useState({
    lessons: 12,
    legal_references: 14,
    quiz_questions: 36,
    scenarios: 18,
    flashcards: 20,
    resources: 6,
  });

  useEffect(() => {
    apiFetch('/api/content/overview')
      .then((d) => setOverview(d))
      .catch(() => {});
  }, []);

  const pillars = [
    {
      icon: Scale,
      title: 'Indian Legal Clarity',
      desc: 'Understand Article 19(1)(a), Article 21 privacy rights, Bharatiya Nyaya Sanhita (BNS) 2023, IT Act 2000, POCSO, and DPDP Act 2023.',
      to: '/legal-rights',
    },
    {
      icon: ShieldCheck,
      title: 'Privacy & Consent First',
      desc: 'Learn the critical difference between casual wide framing, targeted portraits, commercial model releases, and non-consensual sharing.',
      to: '/awareness',
    },
    {
      icon: MapPin,
      title: 'Real-Life Locations',
      desc: 'Clear guidance for Indian railway stations, metro rail, malls, colleges, hospitals, courtrooms, monuments, and drone zones.',
      to: '/situations',
    },
    {
      icon: CheckSquare,
      title: "Practical Do's & Don'ts",
      desc: 'Fast, memorable ethical rules and calm de-escalation steps for street photographers, vloggers, students, and everyday citizens.',
      to: '/dos-and-donts',
    },
  ];

  const tools = [
    {
      icon: Brain,
      title: 'Interactive Quizzes',
      meta: `${overview.quiz_questions}+ MCQs`,
      desc: 'Beginner, intermediate, and advanced levels with instant legal explanations.',
      to: '/quiz',
    },
    {
      icon: Clock,
      title: 'Timed Practice Exam',
      meta: 'Certificate Track',
      desc: 'Simulate an official assessment with timer, review sheet, and score tracking.',
      to: '/practice-exam',
    },
    {
      icon: GitBranch,
      title: 'Scenario Simulator',
      meta: `${overview.scenarios} Scenarios`,
      desc: 'Decide how to act in realistic public photography encounters across India.',
      to: '/scenarios',
    },
    {
      icon: Layers,
      title: 'Flashcards',
      meta: `${overview.flashcards} Cards`,
      desc: 'Flip through essential BNS sections, constitutional articles, and landmark cases.',
      to: '/flashcards',
    },
    {
      icon: FileDown,
      title: 'PDF Field Guides',
      meta: `${overview.resources} Handbooks`,
      desc: 'Download polished, printable pocket guides and checklists formatted for offline use.',
      to: '/resources',
    },
    {
      icon: Award,
      title: 'Verified Certificates',
      meta: 'Downloadable PDF',
      desc: 'Unlock a personalized Course Completion Certificate with a unique verification ID.',
      to: '/certificates',
    },
  ];

  const locations = [
    { icon: Train, name: 'Railway Stations', note: 'Circular 2018/PR/10/24 rules' },
    { icon: Building2, name: 'Malls & Colleges', note: 'Private & campus policies' },
    { icon: Landmark, name: 'Govt. & Courts', note: 'Security & contempt boundaries' },
    { icon: Baby, name: 'Schools & Minors', note: 'POCSO & parental consent' },
  ];

  return (
    <div>
      {/* Hero Section */}
      <section className="relative bg-navy-900 text-white overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_15%,rgba(200,162,77,0.22),transparent_42%),radial-gradient(circle_at_15%_90%,rgba(30,63,111,0.55),transparent_50%)]" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 animate-fade-up">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-navy-800/90 border border-gold-500/40 text-gold-300 text-xs font-semibold tracking-wider uppercase mb-6">
                <Sparkles className="w-3.5 h-3.5" />
                India's Public Photography Legal Awareness Platform
              </div>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.12] tracking-tight">
                Capture Responsibly.{' '}
                <span className="text-gold-400">Know Your Rights.</span>
              </h1>
              <p className="mt-6 text-lg text-slate-300 leading-relaxed max-w-2xl">
                PHOTORA helps citizens, students, vloggers, and photographers navigate public photography, privacy, consent, and individual rights under Indian law — clearly updated for the <strong className="text-white">Bharatiya Nyaya Sanhita (BNS) 2023</strong>.
              </p>
              <div className="mt-8 flex flex-wrap gap-3.5">
                <Link to={user ? '/dashboard' : '/awareness'} className="btn-gold px-6 py-3 text-sm">
                  {user ? 'Open Learning Dashboard' : 'Start Learning Free'}
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/quiz"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-slate-500/60 bg-navy-800/50 text-white font-medium text-sm hover:border-gold-400 hover:text-gold-300 transition"
                >
                  <Brain className="w-4 h-4" /> Take Interactive Quiz
                </Link>
              </div>
              <p className="mt-6 text-xs text-slate-400 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-gold-400 shrink-0" />
                General educational awareness only — aligned with official Indian constitutional & statutory sources.
              </p>
            </div>

            {/* Hero Right Showcase Card */}
            <div className="lg:col-span-5 animate-fade-up">
              <div className="rounded-3xl bg-gradient-to-br from-navy-800/90 to-navy-950 border border-gold-500/30 p-6 sm:p-8 shadow-elevated">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-11 h-11 rounded-2xl bg-gold-500/15 border border-gold-500/40 flex items-center justify-center">
                    <Camera className="w-6 h-6 text-gold-400" />
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-widest text-gold-400 font-semibold">Curriculum Snapshot</p>
                    <p className="text-white font-semibold">Structured Legal Literacy</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3.5 mb-6">
                  {[
                    { val: overview.lessons, label: 'Awareness Lessons' },
                    { val: `${overview.quiz_questions}+`, label: 'Quiz Questions' },
                    { val: overview.scenarios, label: 'Real Scenarios' },
                    { val: overview.legal_references, label: 'Verified Citations' },
                  ].map((s) => (
                    <div key={s.label} className="rounded-2xl bg-navy-900/80 border border-navy-700/80 p-4 text-center">
                      <p className="font-display text-2xl sm:text-3xl font-bold text-gold-400">{s.val}</p>
                      <p className="text-xs text-slate-300 mt-1">{s.label}</p>
                    </div>
                  ))}
                </div>

                <div className="space-y-2.5 text-xs text-slate-300 border-t border-navy-700 pt-5">
                  <div className="flex items-center justify-between">
                    <span>Constitution Art. 19(1)(a) & Art. 21</span>
                    <span className="text-emerald-400 font-semibold">Verified</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>BNS 2023 & Erstwhile IPC Mapping</span>
                    <span className="text-emerald-400 font-semibold">Updated</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>IT Act 2000, POCSO & DPDP Act 2023</span>
                    <span className="text-emerald-400 font-semibold">Included</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="h-1 bg-gradient-to-r from-navy-900 via-gold-500 to-navy-900" />
      </section>

      {/* Core Pillars */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-600 mb-2">Foundations</p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-navy-900">
            Everything You Need to Photograph With Confidence
          </h2>
          <p className="mt-3 text-slate-600 text-sm sm:text-base">
            Clear, plain-language legal awareness backed by Indian constitutional provisions, Supreme Court judgments, and government circulars.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {pillars.map((p) => (
            <Link
              key={p.title}
              to={p.to}
              className="card p-6 group hover:-translate-y-1 hover:shadow-elevated hover:border-gold-400/60 transition-all duration-200"
            >
              <div className="w-12 h-12 rounded-2xl bg-navy-900 text-gold-400 flex items-center justify-center mb-4 group-hover:bg-gold-500 group-hover:text-navy-950 transition">
                <p.icon className="w-6 h-6" />
              </div>
              <h3 className="font-semibold text-navy-900 text-lg">{p.title}</h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">{p.desc}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-gold-700 group-hover:gap-2 transition-all">
                Explore module <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Real-life Locations Strip */}
      <section className="bg-white border-y border-slate-200/80 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-600 mb-1.5">Practical Field Context</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-navy-900">
                Real-Life Rules by Location
              </h2>
            </div>
            <Link to="/situations" className="btn-outline text-xs py-2">
              View All Situations <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {locations.map((loc) => (
              <Link
                key={loc.name}
                to="/situations"
                className="flex items-center gap-4 p-4 rounded-xl bg-[#F4F6F9] border border-slate-200 hover:border-navy-800 hover:bg-navy-50 transition"
              >
                <div className="w-11 h-11 rounded-xl bg-navy-900 text-gold-400 flex items-center justify-center shrink-0">
                  <loc.icon className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-semibold text-navy-900 text-sm">{loc.name}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{loc.note}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Learning Suite */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-600 mb-2">Interactive Platform</p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-navy-900">
            Learn, Practice & Earn Your Certificate
          </h2>
          <p className="mt-3 text-slate-600 text-sm sm:text-base">
            Track completed lessons, challenge yourself with timed exams, solve realistic scenarios, and download verified PDF resources.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {tools.map((t) => (
            <Link
              key={t.title}
              to={t.to}
              className="card p-6 group hover:-translate-y-1 hover:shadow-elevated transition-all duration-200 flex flex-col"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="w-11 h-11 rounded-xl bg-gold-100 text-gold-700 flex items-center justify-center group-hover:bg-navy-900 group-hover:text-gold-400 transition">
                  <t.icon className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-navy-50 text-navy-800 border border-navy-100">
                  {t.meta}
                </span>
              </div>
              <h3 className="font-semibold text-navy-900 text-lg">{t.title}</h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed flex-1">{t.desc}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-navy-900 group-hover:text-gold-700 transition">
                Launch <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* CTA Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="rounded-3xl bg-navy-900 text-white p-8 sm:p-12 relative overflow-hidden">
          <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-[radial-gradient(circle_at_center,rgba(200,162,77,0.25),transparent_70%)]" />
          <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-gold-400 text-xs font-semibold uppercase tracking-[0.2em] mb-2">Start Tracking Progress</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold">
                Ready to become a legally informed, responsible photographer?
              </h2>
              <p className="text-slate-300 text-sm mt-2">
                Create a free learner account to save bookmarks, store quiz history, unlock achievements, and download your course completion certificate.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link to={user ? '/certificates' : '/auth?mode=register'} className="btn-gold px-6 py-3">
                {user ? 'View My Certificate' : 'Create Free Account'}
              </Link>
              <Link to="/legal-library" className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-navy-600 text-slate-200 hover:text-white hover:border-gold-400 text-sm font-medium transition">
                <BookOpen className="w-4 h-4" /> Legal Library
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
