import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, MessageSquare, Minimize2, Send, X } from 'lucide-react';
import { useSiteCatalog } from '../context/SiteCatalogContext';
import {
  buildPublicQuotationPayload,
  generateInquiryRef,
  safeReadJsonResponse,
} from '../lib/domain';
import { submitPublicQuotationRequest } from '../lib/firestoreRepo';

interface ChatTurn {
  role: 'user' | 'model';
  text: string;
}

interface GrowMoreAssistantProps {
  onNavigate: (path: string) => void;
}

const SUGGESTED_PROMPTS = [
  'Which services do you offer?',
  'How does your delivery process work?',
  'What is the starting range for a website?',
  'I want to request a project quote',
];

export function GrowMoreAssistant({ onNavigate }: GrowMoreAssistantProps) {
  const { divisions, siteSettings } = useSiteCatalog();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatTurn[]>([
    {
      role: 'model',
      text: `Hi! Welcome to ${siteSettings.companyName || 'GrowMore'}. Looking for a website, web app, mobile app, or custom automation? Ask me anything or request a tailored quote.`,
    },
  ]);

  // Consented Lead Capture mini-drawer inside chat
  const [showLeadCapture, setShowLeadCapture] = useState(false);
  const [leadName, setLeadName] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [leadDivision, setLeadDivision] = useState(divisions[0]?.name || 'Websites');
  const [leadSummary, setLeadSummary] = useState('');
  const [leadConsent, setLeadConsent] = useState(false);
  const [leadSubmitting, setLeadSubmitting] = useState(false);
  const [leadError, setLeadError] = useState<string | null>(null);
  const [capturedRef, setCapturedRef] = useState<string | null>(null);

  const threadEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open, sending, showLeadCapture]);

  const sendMessage = async (textToSend?: string) => {
    const clean = (textToSend ?? input).trim();
    if (!clean || sending) return;

    const nextHistory: ChatTurn[] = [...messages, { role: 'user', text: clean }];
    setMessages(nextHistory);
    if (!textToSend) setInput('');
    setSending(true);

    try {
      const res = await fetch('/api/chat/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          history: messages.slice(-10),
          message: clean,
        }),
      });
      const { isJson, data } = await safeReadJsonResponse<{ reply?: string; error?: string }>(res);
      if (!isJson || !res.ok || !data?.reply) {
        throw new Error(
          data?.error ||
            'Our AI chat server is offline on this static deployment, but you can request an instant quotation right from "Get Quotation for Your Project" or chat with us on WhatsApp!'
        );
      }
      setMessages((prev) => [...prev, { role: 'model', text: data.reply as string }]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'model',
          text:
            err?.message ||
            'You can submit your scope directly on the Get Quotation for Your Project page or contact our team on WhatsApp.',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleCaptureLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setLeadError(null);
    if (!leadConsent) {
      setLeadError('Please confirm consent before submitting your contact details.');
      return;
    }
    if (leadName.trim().length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(leadEmail.trim())) {
      setLeadError('Please provide a valid full name and email address.');
      return;
    }
    if (leadSummary.trim().length < 5) {
      setLeadError('Please share a brief summary (at least 5 characters).');
      return;
    }
    setLeadSubmitting(true);
    try {
      const ref = generateInquiryRef();
      const payload = buildPublicQuotationPayload({
        referenceNumber: ref,
        division: leadDivision,
        service: 'Assistant Consultation',
        estimatedCost: 'Custom Scope',
        budgetRange: 'Not sure yet — help me scope',
        timeline: 'Flexible / Undecided',
        contactName: leadName,
        contactEmail: leadEmail,
        contactPhone: leadPhone,
        summary: leadSummary,
        source: 'growmore_assistant',
      });
      await submitPublicQuotationRequest(payload);
      setCapturedRef(ref);
      setShowLeadCapture(false);
      setMessages((prev) => [
        ...prev,
        {
          role: 'model',
          text: `Thank you, ${leadName}. Your quotation inquiry has been saved under reference ${ref}. Our team will follow up shortly.`,
        },
      ]);
    } catch (err: any) {
      setLeadError(err?.message || 'Unable to submit inquiry.');
    } finally {
      setLeadSubmitting(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open GrowMore Assistant chat"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 w-[124px] rounded-full gm-btn-primary shadow-lg text-xs font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6]"
        >
          <MessageSquare className="w-4 h-4 shrink-0" />
          <span className="whitespace-nowrap shrink-0">Assistant</span>
        </button>
      ) : (
        <section
          aria-label="GrowMore Assistant chat window"
          className="w-[min(92vw,390px)] h-[min(78vh,560px)] flex flex-col rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#101214] shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3.5 bg-[#101214] text-white flex items-center justify-between gap-3 border-b border-neutral-800">
            <div>
              <h2 className="text-sm font-bold leading-tight">GrowMore Assistant</h2>
              <p className="text-[11px] text-neutral-400">
                AI digital assistant · Grounded service guide
              </p>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Minimize GrowMore Assistant"
                className="p-1.5 rounded-lg text-neutral-300 hover:text-white hover:bg-white/10 transition-colors"
              >
                <Minimize2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close GrowMore Assistant"
                className="p-1.5 rounded-lg text-neutral-300 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Scrollable Message Thread */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F8FAFC] dark:bg-[#101214]">
            {messages.map((turn, idx) => (
              <div
                key={idx}
                className={`flex ${turn.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    turn.role === 'user'
                      ? 'gm-accent-bg'
                      : 'bg-white dark:bg-[#20252B] text-[#101214] dark:text-neutral-100 border border-neutral-200 dark:border-neutral-800'
                  }`}
                >
                  {turn.text}
                </div>
              </div>
            ))}

            {sending && (
              <div className="flex justify-start">
                <div className="rounded-xl px-3.5 py-2.5 text-xs text-[#777F89] bg-white dark:bg-[#20252B] border border-neutral-200 dark:border-neutral-800">
                  Thinking...
                </div>
              </div>
            )}

            {/* Quick Suggested Prompts */}
            {messages.length <= 2 && !showLeadCapture && (
              <div className="pt-1 flex flex-wrap gap-1.5">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    className="text-left text-xs px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#20252B] text-[#101214] dark:text-neutral-200 hover:border-[#3B82F6] transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {/* Consented Lead Capture Panel */}
            {showLeadCapture && (
              <form
                onSubmit={handleCaptureLead}
                className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#20252B] p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#101214] dark:text-white">
                    Share Project Details
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowLeadCapture(false)}
                    className="text-xs text-[#777F89] hover:text-[#101214] dark:hover:text-white"
                  >
                    Cancel
                  </button>
                </div>
                <input
                  type="text"
                  required
                  placeholder="Your full name"
                  aria-label="Your full name"
                  value={leadName}
                  onChange={(e) => setLeadName(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214] text-[#101214] dark:text-white"
                />
                <input
                  type="email"
                  required
                  placeholder="Email address"
                  aria-label="Email address"
                  value={leadEmail}
                  onChange={(e) => setLeadEmail(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214] text-[#101214] dark:text-white"
                />
                <input
                  type="tel"
                  required
                  placeholder="Phone (+91...)"
                  aria-label="Phone number"
                  value={leadPhone}
                  onChange={(e) => setLeadPhone(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214] text-[#101214] dark:text-white"
                />
                <select
                  aria-label="Service division"
                  value={leadDivision}
                  onChange={(e) => setLeadDivision(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214] text-[#101214] dark:text-white"
                >
                  {divisions.map((d) => (
                    <option key={d.slug} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
                <textarea
                  required
                  rows={2}
                  placeholder="Briefly describe what you want to build..."
                  aria-label="Project summary"
                  value={leadSummary}
                  onChange={(e) => setLeadSummary(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214] text-[#101214] dark:text-white"
                />
                <label className="flex items-start gap-2 text-[11px] text-[#4B5563] dark:text-neutral-300">
                  <input
                    type="checkbox"
                    checked={leadConsent}
                    onChange={(e) => setLeadConsent(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>I consent to GrowMore storing this inquiry to respond to my request.</span>
                </label>
                {leadError && <p className="text-[11px] text-red-600 dark:text-red-400">{leadError}</p>}
                <button
                  type="submit"
                  disabled={leadSubmitting}
                  className="w-full py-2 text-xs font-semibold rounded-lg gm-btn-primary"
                >
                  {leadSubmitting ? 'Submitting...' : 'Submit Inquiry'}
                </button>
              </form>
            )}

            {capturedRef && (
              <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400 px-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Reference logged: {capturedRef}</span>
              </div>
            )}

            <div ref={threadEndRef} />
          </div>

          {/* Escalation & Input Bar */}
          <div className="border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#101214] p-3 space-y-2">
            <div className="flex items-center justify-between text-[11px] text-[#777F89]">
              <button
                type="button"
                onClick={() => setShowLeadCapture((v) => !v)}
                className="font-medium text-[#3B82F6] hover:underline"
              >
                {showLeadCapture ? 'Hide inquiry form' : 'Leave contact details'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onNavigate('/start-project');
                }}
                className="inline-flex items-center gap-1 font-medium hover:text-[#101214] dark:hover:text-white"
              >
                Full project form <ArrowRight className="w-3 h-3" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about services, process, or scope..."
                aria-label="Ask GrowMore Assistant"
                className="flex-1 px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#20252B] text-[#101214] dark:text-white focus:outline-none focus:border-[#3B82F6]"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                aria-label="Send message"
                className="p-2.5 rounded-lg gm-btn-primary disabled:opacity-40 transition-opacity"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </section>
      )}
    </div>
  );
}
