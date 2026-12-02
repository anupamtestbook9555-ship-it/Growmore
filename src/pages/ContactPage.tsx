import React, { useState } from 'react';
import { CheckCircle2, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useSiteCatalog } from '../context/SiteCatalogContext';
import {
  buildPublicQuotationPayload,
  contactMessageSchema,
  formatWhatsAppUrl,
  generateInquiryRef,
} from '../lib/domain';
import { submitPublicQuotationRequest } from '../lib/firestoreRepo';

export function ContactPage() {
  const { divisions, siteSettings } = useSiteCatalog();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [topic, setTopic] = useState(divisions[0]?.name || 'Websites');
  const [message, setMessage] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reference, setReference] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = contactMessageSchema.safeParse({
      name,
      email,
      phone,
      company,
      topic,
      message,
      consentAccepted,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Please check your contact details.');
      return;
    }

    setSubmitting(true);
    try {
      const ref = generateInquiryRef();
      const payload = buildPublicQuotationPayload({
        referenceNumber: ref,
        division: parsed.data.topic,
        service: 'General Consultation',
        estimatedCost: 'Custom Consultation',
        budgetRange: 'Not sure yet — help me scope',
        timeline: 'Flexible / Undecided',
        contactName: parsed.data.name,
        contactEmail: parsed.data.email,
        contactPhone: parsed.data.phone,
        companyName: parsed.data.company,
        summary: parsed.data.message,
        source: 'contact_form',
      });
      await submitPublicQuotationRequest(payload);
      setReference(ref);
      setName('');
      setEmail('');
      setPhone('');
      setCompany('');
      setMessage('');
      setConsentAccepted(false);
    } catch (err: any) {
      setError(err?.message || 'Submission failed. Please check your details.');
    } finally {
      setSubmitting(false);
    }
  };

  const quickWaUrl = formatWhatsAppUrl(
    siteSettings.whatsappNumber,
    `Hello ${siteSettings.companyName}, I would like to inquire about ${topic}.`
  );

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-14">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5 space-y-6">
          <p className="text-xs font-medium text-[#777F89]">
            Contact {siteSettings.companyName}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">
            Let’s Discuss Your Goals
          </h1>
          <p className="text-sm sm:text-base text-[#4B5563] dark:text-neutral-300 leading-relaxed">
            Have a question before submitting a full project scope? Send us a note or chat directly on WhatsApp within business hours (IST).
          </p>

          <div className="space-y-4 pt-4 border-t border-neutral-200 dark:border-neutral-800 text-sm">
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-[#3B82F6] mt-1 shrink-0" />
              <div>
                <p className="font-semibold">Studio Office</p>
                <p className="text-[#777F89]">{siteSettings.officeAddress}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="w-4 h-4 text-[#8B5CF6] mt-1 shrink-0" />
              <div>
                <p className="font-semibold">Email</p>
                <a
                  href={`mailto:${siteSettings.contactEmail}`}
                  className="text-[#777F89] hover:text-[#101214] dark:hover:text-white transition-colors"
                >
                  {siteSettings.contactEmail}
                </a>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="w-4 h-4 gm-accent-text mt-1 shrink-0" />
              <div>
                <p className="font-semibold">Phone & Consultation Hours</p>
                <p className="text-[#777F89]">
                  {siteSettings.contactPhone} · {siteSettings.consultationHours}
                </p>
              </div>
            </div>
          </div>

          <div className="pt-2">
            <a
              href={quickWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#065F46] hover:bg-[#047857] dark:bg-[#059669] dark:hover:bg-[#047857] text-white text-xs font-bold shadow-sm transition-colors"
            >
              <MessageCircle className="w-4 h-4 fill-current" />
              Chat Directly on WhatsApp
            </a>
          </div>
        </div>

        <div className="lg:col-span-7">
          {reference ? (
            <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-8 space-y-4">
              <div className="flex items-center gap-3 gm-accent-text">
                <CheckCircle2 className="w-6 h-6" />
                <h2 className="font-display text-xl font-bold">Inquiry Received</h2>
              </div>
              <p className="text-sm text-[#4B5563] dark:text-neutral-300 leading-relaxed">
                Thank you for contacting {siteSettings.companyName}. Your message has been logged under reference{' '}
                <strong className="font-mono text-[#101214] dark:text-white">{reference}</strong>.
              </p>
              <button
                type="button"
                onClick={() => setReference(null)}
                className="px-4 py-2 text-sm font-semibold rounded-lg gm-btn-primary"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-6 sm:p-8 space-y-5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-medium mb-1.5">
                    Full Name *
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ananya Sharma"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="block text-xs font-medium mb-1.5">
                    Work Email *
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ananya@company.in"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-phone" className="block text-xs font-medium mb-1.5">
                    Phone / WhatsApp
                  </label>
                  <input
                    id="contact-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                  />
                </div>
                <div>
                  <label htmlFor="contact-company" className="block text-xs font-medium mb-1.5">
                    Company (Optional)
                  </label>
                  <input
                    id="contact-company"
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Acme Ventures"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="contact-topic" className="block text-xs font-medium mb-1.5">
                  Topic / Category *
                </label>
                <select
                  id="contact-topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                >
                  {divisions.map((d) => (
                    <option key={d.slug} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                  <option value="Partnership / General">Partnership / General</option>
                </select>
              </div>

              <div>
                <label htmlFor="contact-message" className="block text-xs font-medium mb-1.5">
                  Message *
                </label>
                <textarea
                  id="contact-message"
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us about your project or question..."
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs text-[#4B5563] dark:text-neutral-300">
                <input
                  type="checkbox"
                  checked={consentAccepted}
                  onChange={(e) => setConsentAccepted(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  I consent to {siteSettings.companyName} storing my contact details solely to respond to this inquiry.
                </span>
              </label>

              {error && (
                <p role="alert" className="text-sm text-red-600 dark:text-red-400 font-medium">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto px-6 py-3 rounded-xl gm-btn-primary text-sm font-semibold disabled:opacity-60"
              >
                {submitting ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
