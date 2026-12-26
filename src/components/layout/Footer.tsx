import React from 'react';
import { Link } from 'react-router-dom';
import { CivicAlertFooterLogo } from '../common/CivicAlertLogo';
import { ShieldAlert, Mail, MapPin, ExternalLink } from 'lucide-react';
import { openConsentManager } from '../../services/consent';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-[#0F2747] text-slate-300 border-t border-slate-800">
      {/* Top Disclaimer Banner */}
      <div className="bg-[#0b1b31] border-b border-slate-800/80 py-4 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-300">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#F6B800] shrink-0" />
            <span>
              <strong>CivicAlert is an independent civic-tech platform.</strong> We are not a government agency, police department, or emergency response service.
            </span>
          </div>
          <span className="text-slate-300">
            For urgent life-threatening emergencies, call national emergency numbers immediately.
          </span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          {/* Column 1: Brand & Mission */}
          <div className="lg:col-span-2 space-y-4">
            <CivicAlertFooterLogo />
            <p className="text-sm text-slate-300 leading-relaxed max-w-sm">
              Empowering citizens across Nigeria to document environmental hazards, pinpoint affected locations with geographic evidence, and track follow-up progress transparently.
            </p>
            <div className="pt-2 text-xs text-slate-300 space-y-1">
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#0B7A3E]" />
                <span>Operating across Nigerian metropolitan communities</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[#0B7A3E]" />
                <a href="mailto:contact@civicalert.site" className="hover:text-white transition-colors">
                  contact@civicalert.site
                </a>
                <span className="text-slate-300">(mailbox verification pending)</span>
              </div>
            </div>
          </div>

          {/* Column 2: Citizen Product */}
          <div>
            <h3 className="text-sm font-semibold text-white tracking-wider uppercase mb-4">
              Citizen Reporting
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/report" className="hover:text-white transition-colors flex items-center gap-1.5">
                  <span>Report an Issue</span>
                </Link>
              </li>
              <li>
                <Link to="/reports" className="hover:text-white transition-colors">
                  Public Reports Map
                </Link>
              </li>
              <li>
                <Link to="/track" className="hover:text-white transition-colors">
                  Track Your Report
                </Link>
              </li>
              <li>
                <Link to="/#how-it-works" className="hover:text-white transition-colors">
                  How It Works
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Institutional & Legal */}
          <div>
            <h3 className="text-sm font-semibold text-white tracking-wider uppercase mb-4">
              Institutions & Law
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/for-authorities" className="hover:text-white transition-colors">
                  For Authorities
                </Link>
              </li>
              <li>
                <Link to="/pilot-request" className="hover:text-white transition-colors flex items-center gap-1 text-[#E8F5EC] font-medium">
                  <span>Request a Pilot</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
              </li>
              <li>
                <Link to="/know-the-law" className="hover:text-white transition-colors">
                  Know the Law
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-white transition-colors">
                  About CivicAlert
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white transition-colors">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Trust & Transparency */}
          <div>
            <h3 className="text-sm font-semibold text-white tracking-wider uppercase mb-4">
              Trust & Transparency
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/privacy" className="hover:text-white transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-white transition-colors">
                  Terms of Service
                </Link>
              </li>
              <li className="pt-2 text-xs text-slate-300">
                <span className="block font-medium text-slate-300">Data Guarantee:</span>
                Personal contact details are never sold or exposed on public dashboards.
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar: Copyright & Final Legal Note */}
        <div className="mt-12 pt-8 border-t border-slate-800 text-xs text-slate-300 flex flex-col md:flex-row items-center justify-between gap-4">
          <p>© {new Date().getFullYear()} CivicAlert. All rights reserved. Built for Nigerian civic engagement.</p>
          <div className="flex items-center gap-6">
            <Link to="/contact" className="hover:text-white transition-colors">
              Contact
            </Link>
            <button
              type="button"
              onClick={openConsentManager}
              aria-label="Open privacy choices"
              className="min-h-[44px] hover:text-white transition-colors"
            >
              Privacy choices
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
