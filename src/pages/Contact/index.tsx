import React, { useState } from 'react';
import { Button } from '../../components/common/Button';
import { DemoDataBadge } from '../../components/common/DemoDataBadge';
import { Mail, MapPin, Send, AlertCircle, CheckCircle2 } from 'lucide-react';

export const ContactPage: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'demo' | 'error'; text: string } | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!name.trim() || !email.trim() || !subject.trim() || !message.trim()) {
      setFeedback({
        type: 'error',
        text: 'Please complete all required fields.',
      });
      return;
    }

    if (!email.includes('@') || !email.includes('.')) {
      setFeedback({
        type: 'error',
        text: 'Please enter a valid email address.',
      });
      return;
    }

    setIsSubmitting(true);

    setTimeout(() => {
      setIsSubmitting(false);
      // Honest disclosure: explain submission is unavailable without backend email service
      setFeedback({
        type: 'demo',
        text: 'Submission Unavailable: Direct message dispatch is not operational in this frontend demonstration build because an external backend or email delivery service is not configured. For actual inquiries, please reach out directly via contact@civicalert.site.',
      });
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    }, 600);
  };

  return (
    <div className="py-10 lg:py-16 bg-slate-50 min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#087F5B]">
              Get In Touch
            </span>
            <DemoDataBadge />
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#102542] tracking-tight">
            Contact CivicAlert
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#475569]">
            Have inquiries regarding community partnerships, civic-tech research, or pilot opportunities? Send us a message.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          {/* Contact Details Column */}
          <div className="md:col-span-5 bg-[#102542] text-white p-6 sm:p-8 rounded-3xl space-y-6">
            <h2 className="text-xl font-bold">Contact Channels</h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              We welcome engagement from civic advocates, municipal authorities, environmental researchers, and developer volunteers.
            </p>

            <div className="space-y-4 pt-2 text-xs">
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-[#087F5B] shrink-0 mt-0.5" />
                <div>
                  <span className="block text-slate-400 font-bold uppercase tracking-wider">Email</span>
                  <a
                    href="mailto:contact@civicalert.site"
                    className="text-white hover:text-emerald-300 font-medium transition-colors"
                  >
                    contact@civicalert.site
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#087F5B] shrink-0 mt-0.5" />
                <div>
                  <span className="block text-slate-400 font-bold uppercase tracking-wider">Focus Region</span>
                  <span className="text-white">Metropolitan Nigeria (Lagos, Abuja, Rivers)</span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800 text-[11px] text-slate-400 leading-relaxed">
              CivicAlert does not provide 24/7 emergency dispatch. For life-safety crises, dial national emergency lines.
            </div>
          </div>

          {/* Contact Form Column */}
          <div className="md:col-span-7 bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-5">
            {feedback && (
              <div
                className={`p-4 rounded-xl text-xs flex items-start gap-2.5 ${
                  feedback.type === 'demo'
                    ? 'bg-amber-50 border border-amber-200 text-amber-900'
                    : 'bg-rose-50 border border-rose-200 text-rose-800'
                }`}
              >
                {feedback.type === 'demo' ? (
                  <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#102542] uppercase tracking-wider mb-1">
                  Your Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Amina Bello"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-[#102542] focus:ring-2 focus:ring-[#087F5B] min-h-[44px]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#102542] uppercase tracking-wider mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  placeholder="e.g. amina@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-[#102542] focus:ring-2 focus:ring-[#087F5B] min-h-[44px]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#102542] uppercase tracking-wider mb-1">
                  Subject *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Partnership inquiry for neighborhood cleanup"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-[#102542] focus:ring-2 focus:ring-[#087F5B] min-h-[44px]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#102542] uppercase tracking-wider mb-1">
                  Message *
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="How can we assist your community or organization?..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-[#102542] focus:ring-2 focus:ring-[#087F5B]"
                />
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  isLoading={isSubmitting}
                  className="w-full justify-center font-bold"
                  rightIcon={<Send className="w-4 h-4" />}
                >
                  Send Message
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
