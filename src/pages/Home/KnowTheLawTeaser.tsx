import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { BookOpen, Scale, ArrowRight, ShieldCheck } from 'lucide-react';

export const KnowTheLawTeaser: React.FC = () => {
  return (
    <section className="py-16 bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-br from-[#0F2747] to-[#1a385f] rounded-3xl p-8 sm:p-12 text-white shadow-xl relative overflow-hidden">
          {/* Subtle Background Icon */}
          <div className="absolute right-4 -bottom-6 text-white/5 pointer-events-none">
            <Scale className="w-80 h-80" />
          </div>

          <div className="relative z-10 max-w-2xl space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[#E8F5EC] text-xs font-bold uppercase tracking-wider backdrop-blur-xs">
              <BookOpen className="w-3.5 h-3.5 text-[#0B7A3E]" />
              <span>Civic Legal Awareness Center</span>
            </div>

            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Know Your Rights. Understand Your Responsibilities.
            </h2>

            <p className="text-base sm:text-lg text-slate-200 leading-relaxed font-normal">
              Explore educational information about environmental responsibilities, reporting procedures, and relevant public regulations across Nigerian jurisdictions.
            </p>

            <div className="pt-2 flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <Link to="/know-the-law">
                <Button
                  variant="primary"
                  size="md"
                  className="font-bold bg-[#0B7A3E] hover:bg-[#095F31]"
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  Explore Know the Law
                </Button>
              </Link>
              <div className="flex items-center gap-2 text-xs text-slate-300">
                <ShieldCheck className="w-4 h-4 text-[#F6B800]" />
                <span>Cited statutory resources • Non-legal advice notice</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
