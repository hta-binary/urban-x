import React, { useState } from 'react';
import { ChevronDown, MessageCircleQuestion } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const faqData = [
  {
    question: "What sizes do you offer?",
    answer: "We offer S, M, L, XL, and XXL. Please check our Size Guide on each product page before placing your order."
  },
  {
    question: "What material are the T-shirts made of?",
    answer: "Our T-shirts are made from premium quality cotton that is soft, breathable, and comfortable for everyday wear."
  },
  {
    question: "Do you offer custom T-shirt printing?",
    answer: "Yes! We provide custom T-shirt printing. You can upload your own design, logo, or text, and we'll print it on your selected T-shirt."
  },
  {
    question: "How long does delivery take?",
    answer: "Inside Dhaka: 1–2 business days\nOutside Dhaka: 2–5 business days\nDelivery times may vary during holidays or due to courier delays."
  },
  {
    question: "Do you offer Cash on Delivery (COD)?",
    answer: "Yes, Cash on Delivery (COD) is available across Bangladesh."
  },
  {
    question: "Is delivery free?",
    answer: "Yes! We offer FREE delivery on all orders above ৳999.\nOrders below ৳999 are charged according to the courier's delivery fee."
  },
  {
    question: "Can I exchange my T-shirt?",
    answer: "Yes. If you receive the wrong size or a defective product, you can request an exchange within 3 days of receiving your order.\nThe product must be unused, unwashed, and in its original condition."
  },
  {
    question: "Can I cancel my order?",
    answer: "Yes. You can cancel your order before it is shipped. Once the order has been dispatched, it cannot be canceled."
  },
  {
    question: "How can I track my order?",
    answer: "After your order is confirmed, you'll receive an order number. You can use it on our Order Tracking page or contact our support team for updates."
  },
  {
    question: "What payment methods do you accept?",
    answer: "We currently accept:\n• Cash on Delivery (COD)\n• bKash\n• Nagad\n• SSLCommerz (Cards & Mobile Banking)"
  },
  {
    question: "How should I wash my printed T-shirt?",
    answer: "To keep your print looking its best:\n• Wash inside out.\n• Use cold water.\n• Do not bleach.\n• Iron inside out.\n• Avoid tumble drying on high heat."
  },
  {
    question: "How can I contact Urban X?",
    answer: "You can reach us through:\n• Facebook Messenger\n• WhatsApp\n• Email\n• Contact page on our website\nWe usually respond within 24 hours."
  }
];

export default function FAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const toggleFAQ = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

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
        {faqData.map((faq, index) => (
          <div 
            key={index}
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
