import React from 'react';
import { Link } from 'react-router-dom';
import { Camera, Scale, AlertTriangle, ExternalLink } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-navy-950 text-slate-300 mt-auto">
      <div className="h-1 bg-gradient-to-r from-navy-900 via-gold-500 to-navy-900" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Legal Notice */}
        <div className="rounded-xl bg-navy-900 border border-navy-800 p-4 mb-10 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-gold-400 shrink-0 mt-0.5" />
          <p className="text-xs leading-relaxed text-slate-300">
            <strong className="text-gold-300">General Legal Awareness Disclaimer:</strong> PHOTORA is an educational platform designed to promote responsible public photography and awareness of Indian legal principles. Content is not formal legal advice and does not create an advocate-client relationship. Rules vary by state, municipality, venue policy, and situation. Always consult official sources or a qualified advocate for specific matters.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-9 h-9 rounded-xl bg-gold-500 flex items-center justify-center">
                <Camera className="w-5 h-5 text-navy-950" />
              </div>
              <div>
                <p className="font-display font-bold text-white text-lg leading-none">PHOTORA</p>
                <p className="text-[10px] text-gold-400 uppercase tracking-[0.16em] mt-0.5">Public Photography Awareness</p>
              </div>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Empowering citizens, students, and photographers across India to capture responsibly with clarity on privacy, consent, and statutory rights.
            </p>
          </div>

          <div>
            <h4 className="text-white font-semibold text-sm uppercase tracking-wider mb-3">Awareness Modules</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/awareness" className="hover:text-gold-400 transition">Public Photography Awareness</Link></li>
              <li><Link to="/legal-rights" className="hover:text-gold-400 transition">Legal Rights in India</Link></li>
              <li><Link to="/situations" className="hover:text-gold-400 transition">Real-Life Situations</Link></li>
              <li><Link to="/dos-and-donts" className="hover:text-gold-400 transition">Do's and Don'ts</Link></li>
              <li><Link to="/legal-library" className="hover:text-gold-400 transition">Legal Reference Library</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-semibold text-sm uppercase tracking-wider mb-3">Interactive Tools</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/quiz" className="hover:text-gold-400 transition">Interactive Quiz</Link></li>
              <li><Link to="/practice-exam" className="hover:text-gold-400 transition">Timed Practice Exam</Link></li>
              <li><Link to="/flashcards" className="hover:text-gold-400 transition">Learning Flashcards</Link></li>
              <li><Link to="/scenarios" className="hover:text-gold-400 transition">Scenario-Based Learning</Link></li>
              <li><Link to="/resources" className="hover:text-gold-400 transition">Downloadable PDF Guides</Link></li>
              <li><Link to="/certificates" className="hover:text-gold-400 transition">Certificates</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-semibold text-sm uppercase tracking-wider mb-3">Official Indian Portals</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <a href="https://www.indiacode.nic.in/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:text-gold-400 transition">
                  India Code (Central Acts) <ExternalLink className="w-3 h-3" />
                </a>
              </li>
              <li>
                <a href="https://main.sci.gov.in/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:text-gold-400 transition">
                  Supreme Court of India <ExternalLink className="w-3 h-3" />
                </a>
              </li>
              <li>
                <a href="https://www.meity.gov.in/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:text-gold-400 transition">
                  MeitY (IT & DPDP Act) <ExternalLink className="w-3 h-3" />
                </a>
              </li>
              <li>
                <a href="https://cybercrime.gov.in/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:text-gold-400 transition">
                  National Cybercrime Portal <ExternalLink className="w-3 h-3" />
                </a>
              </li>
              <li className="pt-2">
                <Link to="/contact" className="text-gold-400 hover:text-gold-300 font-medium">Contact & Feedback →</Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-navy-800 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} PHOTORA – Public Photography Awareness Platform. Educational Legal Awareness Initiative.</p>
          <p className="inline-flex items-center gap-1.5">
            <Scale className="w-3.5 h-3.5 text-gold-400" /> Aligned with Constitution of India, BNS 2023 & IT Act 2000
          </p>
        </div>
      </div>
    </footer>
  );
}
