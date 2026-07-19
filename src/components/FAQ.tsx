import { useEffect, useState } from 'react';
import { ChevronDown, MessageCircleQuestion } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { supabase } from '../lib/supabase';

interface FaqRow {
  id: string;
  question: string;
  answer: string;
}

const FALLBACK: FaqRow[] = [
  { id: 'fb-1', question: 'What sizes do you offer?', answer: 'We offer S, M, L, XL, and XXL. Please check our Size Guide on each product page before placing your order.' },
  { id: 'fb-2', question: 'How long does delivery take?', answer: 'Inside Dhaka: 1–2 business days\nOutside Dhaka: 2–5 business days' },
  { id: 'fb-3', question: 'Do you offer Cash on Delivery (COD)?', answer: 'Yes, Cash on Delivery (COD) is available across Bangladesh.' },
];

export default function FAQ() {
  const [faqs, setFaqs] = useState<FaqRow[]>(FALLBACK);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  useEffect(() => {
    supabase
      .from('faqs')
      .select('id, question, answer')
      .eq('is_active', true)
      .order('display_order', { ascending: true })
      .then(({ data, error }) => {
        if (!error && data && data.length > 0) setFaqs(data);
      });
  }, []);

  const toggleFAQ = (index: number) => setOpenIndex(openIndex === index ? null : index);

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <div className="text-center mb-10">
        <h2 className="text-3xl font-black uppercase font-sans tracking-tight text-zinc-900 flex items-center justify-center gap-3">
          <MessageCircleQuestion className="w-8 h-8 text-amber-600" /> Frequently Asked Questions
        </h2>
        <p className="text-zinc-500 mt-2 font-mono text-sm uppercase tracking-widest">
          Everything you need to know about our products and services
        </p>
      </div>

      <div className="space-y-4">
        {faqs.map((faq, index) => (
          <div
            key={faq.id}
            className="border border-zinc-200 rounded-2xl overflow-hidden bg-white hover:border-amber-400 transition-colors duration-300"
          >
            <button
              onClick={() => toggleFAQ(index)}
              className="w-full px-6 py-5 flex items-center justify-between text-left focus:outline-none"
            >
              <span className="font-bold text-zinc-800 text-base font-sans tracking-tight pr-4">
                {faq.question}
              </span>
              <ChevronDown
                className={`w-5 h-5 text-zinc-400 transition-transform duration-300 flex-shrink-0 ${openIndex === index ? 'rotate-180 text-amber-600' : ''}`}
              />
            </button>
            <AnimatePresence>
              {openIndex === index && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3, ease: 'easeInOut' }}
                >
                  <div className="px-6 pb-5 pt-1 border-t border-zinc-100/50">
                    <div className="text-zinc-600 text-sm whitespace-pre-line leading-relaxed font-sans">
                      {faq.answer}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
    </section>
  );
}
