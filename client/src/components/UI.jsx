import React from 'react';
import { Loader2, AlertCircle } from 'lucide-react';

export function PageHeader({ eyebrow, title, subtitle, actions, dark = true }) {
  if (!dark) {
    return (
      <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          {eyebrow && (
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-600 mb-2">{eyebrow}</p>
          )}
          <h1 className="font-display text-3xl md:text-4xl font-bold text-navy-900">{title}</h1>
          {subtitle && <p className="mt-2 text-slate-600 max-w-2xl leading-relaxed">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2.5 shrink-0">{actions}</div>}
      </div>
    );
  }
  return (
    <section className="relative bg-navy-900 text-white overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(200,162,77,0.18),transparent_45%)]" />
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-14">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div>
            {eyebrow && (
              <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-gold-400 mb-3">
                <span className="w-6 h-[1.5px] bg-gold-500" />
                {eyebrow}
              </span>
            )}
            <h1 className="font-display text-3xl md:text-4xl font-bold leading-tight">{title}</h1>
            {subtitle && <p className="mt-3 text-slate-300 max-w-2xl leading-relaxed text-sm md:text-base">{subtitle}</p>}
          </div>
          {actions && <div className="flex flex-wrap gap-3 shrink-0">{actions}</div>}
        </div>
      </div>
      <div className="h-[3px] bg-gradient-to-r from-navy-900 via-gold-500 to-navy-900" />
    </section>
  );
}

export function DifficultyBadge({ level }) {
  const map = {
    beginner: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    intermediate: 'bg-amber-50 text-amber-800 border-amber-200',
    advanced: 'bg-rose-50 text-rose-700 border-rose-200',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border capitalize ${map[level] || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
      {level || 'general'}
    </span>
  );
}

export function LoadingState({ message = 'Loading content...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-slate-500">
      <Loader2 className="w-8 h-8 animate-spin text-gold-500 mb-3" />
      <p className="text-sm font-medium">{message}</p>
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="card p-8 text-center max-w-md mx-auto my-10">
      <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-3" />
      <p className="text-slate-700 font-medium mb-4">{message || 'Something went wrong.'}</p>
      {onRetry && (
        <button onClick={onRetry} className="btn-primary">
          Try Again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="card p-10 text-center">
      {Icon && (
        <div className="w-12 h-12 rounded-2xl bg-navy-50 text-navy-800 flex items-center justify-center mx-auto mb-4">
          <Icon className="w-6 h-6" />
        </div>
      )}
      <h3 className="text-lg font-semibold text-navy-900">{title}</h3>
      {description && <p className="text-sm text-slate-500 mt-1.5 max-w-md mx-auto">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ProgressBar({ value = 0, className = '' }) {
  const clamped = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <div className={`w-full h-2.5 bg-slate-200 rounded-full overflow-hidden ${className}`}>
      <div
        className="h-full bg-gradient-to-r from-navy-800 to-gold-500 rounded-full transition-all duration-500"
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
