import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { MessageCircle, Send, X } from 'lucide-react';
import { useSiteCatalog } from '../context/SiteCatalogContext';
import { formatWhatsAppUrl } from '../lib/domain';

const QUICK_TEMPLATES = [
  'I need a website quote',
  'Ask about mobile or web app development',
  'Custom software & automation inquiry',
];

export function WhatsAppWidget() {
  const { siteSettings } = useSiteCatalog();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('Hello! I would like to discuss a digital project with you.');

  const openWhatsApp = (text: string) => {
    const clean = text.trim() || `Hello ${siteSettings.companyName}, I would like a project quote.`;
    const url = formatWhatsAppUrl(siteSettings.whatsappNumber, clean);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed bottom-20 right-5 z-40 flex flex-col items-end">
      <AnimatePresence>
        {open && (
          <motion.section
            aria-label="WhatsApp quick chat widget"
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className="mb-3 w-[min(92vw,390px)] h-[min(78vh,560px)] max-h-[calc(100vh-6.5rem)] flex flex-col rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#101214] shadow-2xl overflow-hidden"
          >
            <div className="px-4 py-3.5 bg-[#064E3B] text-white flex items-center justify-between gap-3 border-b border-[#047857]/40">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-full bg-[#047857] text-white flex items-center justify-center shrink-0">
                  <MessageCircle className="w-4 h-4 fill-current" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-sm font-bold leading-tight truncate">
                    {siteSettings.companyName} WhatsApp
                  </h2>
                  <p className="text-[11px] text-emerald-200 truncate">
                    Direct project quote & scope desk
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close WhatsApp widget"
                className="p-1.5 rounded-lg text-emerald-100 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F8FAFC] dark:bg-[#101214]">
              <div className="rounded-xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed bg-white dark:bg-[#20252B] text-[#101214] dark:text-neutral-100 border border-neutral-200 dark:border-neutral-800">
                Pick a quick topic or customize your message below to start a direct WhatsApp conversation with our team.
              </div>

              <div className="space-y-2 pt-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#777F89] px-0.5">
                  Quick Topics
                </p>
                {QUICK_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl}
                    type="button"
                    onClick={() => {
                      setMessage(tpl);
                      openWhatsApp(tpl);
                    }}
                    className="w-full text-left px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#20252B] text-xs font-medium text-[#101214] dark:text-neutral-100 hover:border-[#065F46] dark:hover:border-[#059669] transition-colors"
                  >
                    {tpl}
                  </button>
                ))}
              </div>

              <div className="space-y-1.5 pt-1">
                <label
                  htmlFor="whatsapp-custom-message"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-[#777F89] px-0.5"
                >
                  Your Message
                </label>
                <textarea
                  id="whatsapp-custom-message"
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  aria-label="Custom WhatsApp message"
                  placeholder="Write your project inquiry..."
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#20252B] text-[#101214] dark:text-white focus:outline-none focus:border-[#065F46] dark:focus:border-[#059669]"
                />
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                openWhatsApp(message);
              }}
              className="border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#101214] p-3.5"
            >
              <button
                type="submit"
                data-testid="whatsapp-send-btn"
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#065F46] hover:bg-[#047857] dark:bg-[#059669] dark:hover:bg-[#047857] text-white text-xs font-bold transition-colors shadow-sm"
              >
                <Send className="w-3.5 h-3.5" />
                Continue on WhatsApp
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Close WhatsApp quick chat' : 'Chat on WhatsApp'}
        data-testid="whatsapp-floating-toggle"
        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 w-[124px] rounded-full bg-[#065F46] hover:bg-[#047857] dark:bg-[#059669] dark:hover:bg-[#047857] text-white shadow-lg text-xs font-bold transition-all hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#065F46]"
      >
        <MessageCircle className="w-4 h-4 fill-current shrink-0" />
        <span className="whitespace-nowrap">WhatsApp</span>
      </button>
    </div>
  );
}
