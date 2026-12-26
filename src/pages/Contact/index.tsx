import React, { useState } from 'react';
import { Button } from '../../components/common/Button';
import { DemoDataBadge } from '../../components/common/DemoDataBadge';
import { ModeNotice, HoneypotField } from '../../components/common/ModeNotice';
import { api, apiErrorText } from '../../services/apiClient';
import { Turnstile } from '../../components/common/Turnstile';
import { publicMode } from '../../services/publicData';
import { Mail, MapPin, Send, AlertCircle, CheckCircle2 } from 'lucide-react';

export const ContactPage: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const isLive = publicMode() === 'live';
  const [honeypot, setHoneypot] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'demo' | 'error' | 'success'; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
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

    if (!isLive) {
      // Honest demo state: nothing is stored or transmitted, and the
      // entered text is kept so the user can copy it into an email.
      setFeedback({
        type: 'demo',
        text: 'Submission unavailable: the CivicAlert API is not configured for this site, so this form cannot store or send your message. Nothing was transmitted. For actual inquiries, please reach out directly via contact@civicalert.site (mailbox verification pending).',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await api.contact({
        name: name.trim(),
        email: email.trim(),
        subject: subject.trim(),
        message: message.trim(),
        website: honeypot,
      });
      setFeedback({ type: 'success', text: result.message });
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setFeedback({
        type: 'error',
        text: `${apiErrorText(err)} Your message was not stored. Please try again or email contact@civicalert.site.`,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="py-10 lg:py-16 bg-slate-50 min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#0B7A3E]">
              Get In Touch
            </span>
            {!isLive && <DemoDataBadge />}
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0F2747] tracking-tight">
            Contact CivicAlert
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#475569]">
            Have inquiries regarding community partnerships, civic-tech research, or pilot opportunities? Send us a message.
          </p>
          <div className="mt-4">
            {isLive ? (
              <ModeNotice variant="live">
                Messages are stored in the CivicAlert admin inbox for review. This form is
                not monitored for emergencies — call 112 or 767.
              </ModeNotice>
            ) : (
              <ModeNotice variant="demo">
                <strong>Demonstration only:</strong> the CivicAlert API is not configured
                for this site, so this form cannot store or send messages.
              </ModeNotice>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          {/* Contact Details Column */}
          <div className="md:col-span-5 bg-[#0F2747] text-white p-6 sm:p-8 rounded-3xl space-y-6">
            <h2 className="text-xl font-bold">Contact Channels</h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              We welcome engagement from civic advocates, municipal authorities, environmental researchers, and developer volunteers.
            </p>

            <div className="space-y-4 pt-2 text-xs">
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-[#0B7A3E] shrink-0 mt-0.5" />
                <div>
                  <span className="block text-slate-300 font-bold uppercase tracking-wider">Email</span>
                  <a
                    href="mailto:contact@civicalert.site"
                    className="text-white hover:text-emerald-300 font-medium transition-colors"
                  >
                    contact@civicalert.site
                  </a>
                  <span className="block text-slate-300">(mailbox verification pending)</span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#0B7A3E] shrink-0 mt-0.5" />
                <div>
                  <span className="block text-slate-300 font-bold uppercase tracking-wider">Focus Region</span>
                  <span className="text-white">Metropolitan Nigeria (Lagos, Abuja, Rivers)</span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800 text-xs text-slate-300 leading-relaxed">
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
                    : feedback.type === 'success'
                      ? 'bg-[#E8F5EC] border border-[#0B7A3E]/30 text-[#14532d]'
                      : 'bg-rose-50 border border-rose-200 text-rose-800'
                }`}
              >
                {feedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-[#0B7A3E] shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="contact-name" className="block text-xs font-bold text-[#0F2747] uppercase tracking-wider mb-1">
                  Your Full Name *
                </label>
                <input id="contact-name"                   type="text"
                  required
                  placeholder="e.g. Amina Bello"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-[#0F2747] focus:ring-2 focus:ring-[#0B7A3E] min-h-[44px]"
                />
              </div>

              <div>
                <label htmlFor="contact-email" className="block text-xs font-bold text-[#0F2747] uppercase tracking-wider mb-1">
                  Email Address *
                </label>
                <input id="contact-email"                   type="email"
                  required
                  placeholder="e.g. amina@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-[#0F2747] focus:ring-2 focus:ring-[#0B7A3E] min-h-[44px]"
                />
              </div>

              <div>
                <label htmlFor="contact-subject" className="block text-xs font-bold text-[#0F2747] uppercase tracking-wider mb-1">
                  Subject *
                </label>
                <input id="contact-subject"                   type="text"
                  required
                  placeholder="e.g. Partnership inquiry for neighborhood cleanup"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-[#0F2747] focus:ring-2 focus:ring-[#0B7A3E] min-h-[44px]"
                />
              </div>

              <div>
                <label htmlFor="contact-message" className="block text-xs font-bold text-[#0F2747] uppercase tracking-wider mb-1">
                  Message *
                </label>
                <textarea id="contact-message"                   rows={4}
                  required
                  placeholder="How can we assist your community or organization?..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-[#0F2747] focus:ring-2 focus:ring-[#0B7A3E]"
                />
              </div>

              <HoneypotField value={honeypot} onChange={setHoneypot} />
              <Turnstile action="contact" />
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
