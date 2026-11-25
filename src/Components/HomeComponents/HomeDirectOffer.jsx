import React, { useState, lazy, Suspense } from "react";
import { useTranslation } from "react-i18next";
// Lazy-load so framer-motion stays out of the critical bundle
const BookingModal = lazy(() => import("../HelperComponents/BookingModal"));
import { trackBookingClick } from "../Analytics/pixelEvents";

// Lightweight inline SVGs exactly matching prerendered SSR HTML
const IconSparkles = ({ className = "w-3.5 h-3.5" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
    <path d="M20 3v4" />
    <path d="M22 5h-4" />
    <path d="M4 17v2" />
    <path d="M5 18H3" />
  </svg>
);
const IconTag = ({ className = "w-5 h-5 text-[#c2410c]" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z" />
    <circle cx="7.5" cy="7.5" r=".5" fill="currentColor" />
  </svg>
);
const IconBriefcase = ({ className = "w-5 h-5 text-[#01366E]" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
    <rect width="20" height="14" x="2" y="6" rx="2" />
  </svg>
);
const IconClock = ({ className = "w-5 h-5 text-emerald-700" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </svg>
);
const IconShieldCheck = ({ className = "w-5 h-5 text-[#c2410c]" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);
const IconCalendar = ({ className = "w-5 h-5" }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M8 2v4" />
    <path d="M16 2v4" />
    <rect width="18" height="18" x="3" y="4" rx="2" />
    <path d="M3 10h18" />
  </svg>
);

export default function HomeDirectOffer() {
  const { t } = useTranslation();
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);

  const perks = [
    {
      title: t("directOffer.discountTitle", "10% Direct Booking Discount"),
      desc: t("directOffer.discountDesc", "Instant 10% savings when booking directly with us — no OTA markups."),
      icon: <IconTag className="w-5 h-5 text-[#c2410c]" />,
    },
    {
      title: t("directOffer.luggageTitle", "Free Luggage Storage"),
      desc: t("directOffer.luggageDesc", "Leave your bags safely while trekking the Himalayas."),
      icon: <IconBriefcase className="w-5 h-5 text-[#01366E]" />,
    },
    {
      title: t("directOffer.whatsappTitle", "Instant WhatsApp Confirmation"),
      desc: t("directOffer.whatsappDesc", "24/7 replies, airport transfer help, and personal assistance."),
      icon: <IconClock className="w-5 h-5 text-emerald-700" />,
    },
    {
      title: t("directOffer.bestRateTitle", "Book Direct & Save 10%"),
      desc: t("directOffer.bestRateDesc", "Transparent, honest pricing with no hidden fees."),
      icon: <IconShieldCheck className="w-5 h-5 text-[#c2410c]" />,
    },
  ];

  return (
    <section className="py-10 bg-amber-50/60 border-y border-amber-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row items-center gap-8">

          {/* Left: Perks grid */}
          <div className="flex-1 space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-100 text-[#c2410c] text-xs font-bold uppercase tracking-wider mb-1">
              <IconSparkles className="w-3.5 h-3.5" />
              <span>{t("directOffer.badge", "Why Book Direct")}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#01366E]">
              {t("directOffer.title", "Book Directly with Us & Save 10%")}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {perks.map((perk, idx) => (
                <div key={idx} className="flex items-start gap-3 p-3 rounded-xl bg-white border border-slate-100 shadow-sm">
                  <div className="p-1.5 rounded-lg bg-slate-50 shrink-0 mt-0.5">
                    {perk.icon}
                  </div>
                  <div>
                    <strong className="block text-xs sm:text-sm text-slate-900 font-bold">{perk.title}</strong>
                    <span className="text-[11px] text-slate-500 leading-snug block">{perk.desc}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Single CTA */}
          <div className="flex flex-col items-center gap-3 shrink-0">
            <a
              href="/book-now"
              onClick={(e) => {
                e.preventDefault();
                trackBookingClick("direct_offer_section");
                setIsBookingModalOpen(true);
              }}
              className="px-8 py-4 rounded-2xl bg-[#c2410c] bg-gradient-to-r from-[#FB6C01] to-amber-500 hover:from-amber-600 hover:to-[#FB6C01] text-white font-bold text-base shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105 flex items-center gap-2 min-h-[48px]"
            >
              <IconCalendar className="w-5 h-5" />
              <span>{t("directOffer.cta", "Book Direct & Save 10%")}</span>
            </a>
            <p className="text-[11px] text-slate-500 text-center font-medium">
              {`🛡️ ${t("directOffer.disclaimer", "Best direct-booking offer. Contact us for availability.")}`}
            </p>
          </div>
        </div>
      </div>

      {isBookingModalOpen && (
        <Suspense fallback={null}>
          <BookingModal
            isOpen={isBookingModalOpen}
            onClose={() => setIsBookingModalOpen(false)}
          />
        </Suspense>
      )}
    </section>
  );
}
