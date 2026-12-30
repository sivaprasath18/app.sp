import React, { useState } from 'react';
import { CheckCircle2, XCircle, Printer, ShieldAlert } from 'lucide-react';
import { PageHeader } from '../components/UI';

const CATEGORIES = ['All', 'Public Streets', 'Privacy & Consent', 'Transit & Venues', 'Children & Safety', 'Online Sharing'];

const ITEMS = [
  {
    category: 'Public Streets',
    dos: [
      'Shoot wide-angle scenes of open streets, heritage facades, and festivals where people are incidental.',
      'Stay clear of footpaths, road lanes, emergency vehicles, and yellow railway platform lines.',
      'Keep your camera visible and be transparent about what you are capturing.',
      'Carry a valid ID and journey/platform ticket inside Indian Railway stations.',
    ],
    donts: [
      'Do not block traffic, pedestrians, or ambulance pathways to get a shot.',
      'Do not photograph restricted defence, military, or strategic installations even from a public road.',
      'Do not perform dangerous stunts on railway tracks or moving train footboards.',
      'Do not follow or persistently photograph someone who clearly objects.',
    ],
  },
  {
    category: 'Privacy & Consent',
    dos: [
      'Ask politely before clicking close-up portraits of identifiable strangers.',
      'Obtain a signed written model release for commercial, brand, or stock photography.',
      'Respect "No" immediately — lower your camera without arguing about rights.',
      'Recognize that consent to capture a private photo does NOT include consent to share it.',
    ],
    donts: [
      'Never shoot inside washrooms, changing rooms, trial rooms, or private residences.',
      'Never zoom into private balconies or apartment windows using telephoto lenses.',
      'Never record private medical consultations, ICUs, or hospital patients without consent.',
      'Never forward consensually clicked private images to friends or group chats (BNS s.77).',
    ],
  },
  {
    category: 'Transit & Venues',
    dos: [
      'Check entrance signage at shopping malls, cafés, museums, and metro stations.',
      'Apply to the Zonal Railway CPRO office for commercial shoots or large tripod rigs.',
      'Check DGCA Digital Sky airspace maps (Green/Yellow/Red) before flying any drone.',
      'Follow temporary police/security cordons around VIP movement or active crime scenes.',
    ],
    donts: [
      'Do not refuse to leave private property (malls, hotels, offices) after management withdraws permission (BNS s.329).',
      'Do not record audio/video inside courtrooms without presiding judge permission.',
      'Do not film X-ray screens or CISF security desks at airports or metro checkpoints.',
      'Do not bring tripods or drones to ASI monuments without prior official approval.',
    ],
  },
  {
    category: 'Children & Safety',
    dos: [
      'Always seek explicit permission from a parent or lawful guardian before photographing a child.',
      'Check school or institutional event policies before sharing group photos publicly.',
      'Respect the anonymity of child victims and juveniles (Juvenile Justice Act s.74).',
      'Be vigilant and report any suspected exploitation of minors via cybercrime.gov.in or 1098.',
    ],
    donts: [
      'Never take secret close-up photos of strangers’ children in parks, schools, or malls.',
      'Never post school uniform badges, name tags, or live GPS tags revealing a child’s routine.',
      'Never store, share, or browse any indecent imagery involving minors (POCSO Act & IT Act s.67B).',
      'Never film injured accident victims instead of calling 112/108 for help.',
    ],
  },
  {
    category: 'Online Sharing',
    dos: [
      'Verify context carefully before captioning any public photograph.',
      'Blur sensitive details such as vehicle plates or innocent bystanders in grievance reports.',
      'Credit collaborators and respect copyright ownership (Copyright Act, 1957).',
      'Honour reasonable takedown requests from private citizens whenever possible.',
    ],
    donts: [
      'Never attach false criminal accusations or defamatory captions to strangers’ photos (BNS s.356).',
      'Never monetize street photos in ways violating DPDP Act commercial consent principles.',
      'Never livestream medical emergencies, domestic fights, or moments of acute grief.',
      'Never upload obscene or sexually explicit imagery online (IT Act s.67/67A).',
    ],
  },
];

export default function DosAndDontsPage() {
  const [filter, setFilter] = useState('All');
  const shown = filter === 'All' ? ITEMS : ITEMS.filter((i) => i.category === filter);

  return (
    <div>
      <PageHeader
        eyebrow="Quick Field Reference"
        title="Do's and Don'ts of Public Photography"
        subtitle="Clear, practical guidelines to protect your freedom of expression while upholding others’ privacy, safety, and dignity under Indian law."
        actions={
          <button onClick={() => window.print()} className="btn-gold print:hidden">
            <Printer className="w-4 h-4" /> Print Checklist
          </button>
        }
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {/* Category Filters */}
        <div className="flex flex-wrap gap-2 print:hidden">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              className={`px-4 py-2 rounded-full text-xs font-semibold border transition ${
                filter === cat
                  ? 'bg-navy-900 text-white border-navy-900'
                  : 'bg-white text-slate-600 border-slate-300 hover:border-navy-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Comparison Cards */}
        <div className="space-y-6">
          {shown.map((section) => (
            <div key={section.category} className="card overflow-hidden">
              <div className="bg-navy-900 text-white px-6 py-4 flex items-center justify-between">
                <h2 className="font-display text-xl font-bold">{section.category}</h2>
                <span className="text-xs text-gold-400 font-semibold uppercase tracking-wider">Responsible Practice</span>
              </div>
              <div className="grid md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200">
                <div className="p-6 bg-emerald-50/40">
                  <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-emerald-800 mb-4">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" /> Recommended Do's
                  </h3>
                  <ul className="space-y-3">
                    {section.dos.map((d, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-sm text-slate-700 leading-relaxed">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-6 bg-rose-50/40">
                  <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-rose-800 mb-4">
                    <XCircle className="w-5 h-5 text-rose-600" /> Strictly Avoid (Don'ts)
                  </h3>
                  <ul className="space-y-3">
                    {section.donts.map((d, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-sm text-slate-700 leading-relaxed">
                        <XCircle className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* De-escalation Reminder */}
        <div className="rounded-2xl bg-gold-50 border border-gold-200 p-6 flex items-start gap-4">
          <ShieldAlert className="w-6 h-6 text-gold-700 shrink-0 mt-0.5" />
          <div>
            <h3 className="font-semibold text-navy-900">Golden Rule of De-escalation</h3>
            <p className="text-sm text-slate-700 mt-1 leading-relaxed">
              If anyone feels uncomfortable about your camera, lower it calmly, smile, introduce your simple purpose, and disengage respectfully. In India, emergency helpline <strong>112</strong> is available for immediate safety concerns, and <strong>cybercrime.gov.in</strong> handles non-consensual online image sharing.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
