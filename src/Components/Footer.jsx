import React, { useState, lazy, Suspense } from "react";
import { Link } from "react-router-dom";
import {
  Facebook,
  Mail,
  Phone,
  MapPin,
  QrCode,
  Smartphone,
  ExternalLink,
  Sparkles,
  CalendarCheck,
  Lock,
} from "lucide-react";
import { useTranslation } from "react-i18next";
// Inline SVGs replace react-icons to avoid the full library bundle
const FaTiktok = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1V9.01a6.31 6.31 0 00-.79-.05 6.34 6.34 0 00-6.34 6.34 6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.33-6.34V8.88a8.21 8.21 0 004.79 1.54V7.01a4.85 4.85 0 01-1.02-.32z"/>
  </svg>
);
const FaWhatsapp = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
  </svg>
);
const FaYoutube = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
  </svg>
);
// Lazy-load BookingModal so framer-motion stays out of the critical bundle
const BookingModal = lazy(() => import("./HelperComponents/BookingModal"));
import { trackMetaEvent, trackOtaClick, trackBookingClick, trackWhatsAppClick, trackPhoneCallClick, trackEmailClick } from "./Analytics/pixelEvents";
import hotelLogo from "../assets/logo2.webp";
import { useCMS } from "../Context/CMSContext";

export default function Footer() {
  const { t } = useTranslation();
  const { channels } = useCMS();
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);

  const handleBookingClick = () => {
    trackBookingClick("footer_cta", {
      cta_location: "footer",
      cta_text: "Book Your Stay",
      source_page: typeof window !== "undefined" ? window.location.pathname : "/",
    });
    setIsBookingModalOpen(true);
  };

  const socialLinks = [
    {
      icon: Facebook,
      href: "https://www.facebook.com/share/1JYojEJGiL/",
      label: "Facebook",
      color: "hover:text-blue-500 hover:bg-blue-500/10",
    },
    {
      icon: FaTiktok,
      href: "https://www.tiktok.com/@sherpa.soul?_t=ZS-8ytRMKvOf4a&_r=1",
      label: "TikTok",
      color: "hover:text-pink-500 hover:bg-pink-500/10",
    },
    {
      icon: FaYoutube,
      href: "https://www.youtube.com/@HotelSherpaSoul26",
      label: "YouTube",
      color: "hover:text-red-500 hover:bg-red-500/10",
    },
    {
      icon: FaWhatsapp,
      href: "https://wa.me/9779818259472?text=Hi%20Hotel%20Sherpa%20Soul%2C%20I%20would%20like%20to%20check%20room%20availability.",
      label: "WhatsApp",
      color: "hover:text-green-500 hover:bg-green-500/10",
    },
    {
      icon: Mail,
      href: "mailto:info@hotelsherpasoul.com",
      label: "Email",
      color: "hover:text-red-500 hover:bg-red-500/10",
    },
  ];

  const contactInfo = [
    {
      icon: Phone,
      label: t("footer.contactUs.phone"),
      href: "tel:+9779851068219",
    },
    {
      icon: Mail,
      label: t("footer.contactUs.email"),
      href: "mailto:info@hotelsherpasoul.com",
    },
    {
      icon: MapPin,
      label: t("footer.contactUs.address"),
      href: "https://maps.app.goo.gl/nDB9DnLtb6taeaLRA",
    },
  ];

  const quickLinks = [
    { to: "/", key: "home", defaultLabel: "Home" },
    { to: "/rooms", key: "rooms", defaultLabel: "Rooms & Suites" },
    { to: "/about", key: "aboutUs", defaultLabel: "About Us" },
    { to: "/services", key: "services", defaultLabel: "Services & Amenities" },
    { to: "/reviews", key: "reviews", defaultLabel: "Guest Reviews" },
    { to: "/gallery", key: "gallery", defaultLabel: "Photo Gallery" },
    { to: "/blog", key: "blog", defaultLabel: "Travel Blog" },
    { to: "/guest-guide", key: "guestGuide", defaultLabel: "Guest Guide" },
    { to: "/contact", key: "contact", defaultLabel: "Contact & Location" },
  ];

  return (
    <footer style={{ backgroundColor: "#0f172a" }} className="cv-auto-md bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white font-sans relative overflow-hidden">
      {isBookingModalOpen && (
        <Suspense fallback={null}>
          <BookingModal
            isOpen={isBookingModalOpen}
            onClose={() => setIsBookingModalOpen(false)}
          />
        </Suspense>
      )}

      {/* Decorative background pattern */}
      <div className="absolute inset-0 opacity-5">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23ffffff' fill-opacity='0.1'%3E%3Cpath d='m0 40l40-40h-40v40zm40 0v-40h-40l40 40z'/%3E%3C/g%3E%3C/svg%3E")`,
          }}
        />
      </div>

      {/* Main footer content */}
      <div className="relative px-4 sm:px-6 lg:px-20 pt-12">
        <div className="max-w-7xl mx-auto">
          {/* Section 12: Footer CTA Banner */}
          <div className="relative mb-14 overflow-hidden rounded-3xl bg-gradient-to-r from-amber-600 via-amber-700 to-amber-800 p-8 sm:p-12 shadow-2xl border border-amber-400/30">
            <div className="absolute top-0 right-0 -mt-10 -mr-10 w-64 h-64 rounded-full bg-white/10 blur-2xl pointer-events-none" />
            <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-amber-100 text-xs font-bold uppercase tracking-widest mb-3 backdrop-blur-sm">
                  <Sparkles className="w-3.5 h-3.5 text-amber-200" />
                  {t("footer.cta.badge", "Hotel Sherpa Soul • Thamel, Kathmandu")}
                </div>
                <h3 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight mb-3">
                  {t("footer.cta.heading", "Ready to Sleep Well?")}
                </h3>
                <p className="text-amber-100 text-sm sm:text-base leading-relaxed">
                  {t(
                    "footer.cta.copy",
                    "Stay in the heart of Thamel and make Hotel Sherpa Soul your comfortable base for Kathmandu and your journey through Nepal."
                  )}
                </p>
              </div>
              <div className="flex-shrink-0">
                <button
                  onClick={handleBookingClick}
                  className="px-8 py-4 bg-white text-slate-900 hover:bg-amber-50 font-bold rounded-2xl shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-0.5 text-base sm:text-lg flex items-center gap-2"
                >
                  <CalendarCheck className="w-5 h-5 text-amber-600" />
                  <span>{t("footer.cta.button", "Book Your Stay")}</span>
                </button>
              </div>
            </div>
          </div>

          {/* 4 Column Layout on large screens, 1 column on mobile */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 lg:gap-12 mb-12">
            {/* Column 1: Brand & Description (Section 13) */}
            <div className="space-y-6">
              {/* Logo and Brand */}
              <div className="flex items-center gap-4 mb-6">
                <Link to="/" className="inline-block">
                  <img
                    src={hotelLogo}
                    alt="Hotel Sherpa Soul Kathmandu"
                    loading="lazy"
                    decoding="async"
                    width="200"
                    height="64"
                    className="h-16 w-auto max-w-[200px] object-contain bg-white/95 px-3 py-1.5 rounded-xl shadow-md"
                  />
                </Link>
                <div>
                  <p className="text-xl font-bold text-white mb-1">
                    {t("footer.brand.title", "Hotel Sherpa Soul")}
                  </p>
                  <p className="text-amber-400 text-xs font-semibold tracking-wide">
                    {t("footer.brand.tagline", "No Restaurant. No Noise. Sleep Well.")}
                  </p>
                </div>
              </div>

              {/* Description */}
              <p className="text-gray-300 leading-relaxed text-sm">
                {t(
                  "footer.brand.description",
                  "Hotel Sherpa Soul is a peaceful and comfortable hotel in Thamel, Kathmandu, created for travelers looking for a convenient location, comfortable rooms and a good night's sleep."
                )}
              </p>

              {/* Social Media */}
              <div className="space-y-4">
                <h4 className="text-sm font-semibold text-[#FB6C01] uppercase tracking-wider flex items-center gap-2">
                  <span className="w-4 h-px bg-[#FB6C01]"></span>
                  {t("footer.followUs.title")}
                </h4>
                <div className="flex gap-3">
                  {socialLinks.map((social, index) => (
                    <a
                      key={index}
                      href={social.href}
                      target={
                        social.href.startsWith("http") ? "_blank" : undefined
                      }
                      rel={
                        social.href.startsWith("http")
                          ? "noopener noreferrer"
                          : undefined
                      }
                      onClick={() => {
                        if (social.label === "WhatsApp" || social.href.includes("wa.me")) {
                          trackWhatsAppClick("footer_social", { source_page: typeof window !== "undefined" ? window.location.pathname : "/" });
                        } else if (social.href.startsWith("mailto:")) {
                          trackEmailClick("footer_social", { email: "info@hotelsherpasoul.com", source_page: typeof window !== "undefined" ? window.location.pathname : "/" });
                        }
                      }}
                      className={`p-2.5 bg-slate-800/50 backdrop-blur-sm rounded-lg transition-all duration-300 transform hover:scale-110 hover:translate-y-[-1px] border border-slate-700/50 ${social.color} group`}
                      aria-label={social.label}
                    >
                      <social.icon
                        size={18}
                        className="transition-transform duration-300 group-hover:scale-110"
                      />
                    </a>
                  ))}
                </div>
              </div>
            </div>

            {/* Column 2: Quick Links */}
            <div className="space-y-6">
              <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                <span className="w-1 h-6 bg-gradient-to-b from-[#FB6C01] to-transparent rounded-full"></span>
                {t("footer.quickLinks.title")}
              </h3>
              <ul className="space-y-3">
                {quickLinks.map((link) => (
                  <li key={link.key}>
                    <Link
                      to={link.to}
                      className="text-gray-300 hover:text-[#FB6C01] transition-all duration-300 flex items-center group py-1 text-sm"
                    >
                      <span className="w-0 h-px bg-[#FB6C01] mr-0 group-hover:w-3 group-hover:mr-3 transition-all duration-300 rounded-full"></span>
                      <span className="group-hover:translate-x-1 transition-transform duration-300">
                        {t(`footer.quickLinks.links.${link.key}`, link.defaultLabel)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 3: Contact Info */}
            <div className="space-y-6">
              <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                <span className="w-1 h-6 bg-gradient-to-b from-[#FB6C01] to-transparent rounded-full"></span>
                {t("footer.contactUs.title")}
              </h3>
              <ul className="space-y-4">
                {contactInfo.map((item, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-3 text-gray-300 hover:text-white transition-colors duration-300 group"
                  >
                    <div className="p-2 bg-gradient-to-br from-[#FB6C01]/20 to-[#FB6C01]/10 rounded-lg group-hover:from-[#FB6C01] group-hover:to-[#8B7355] transition-all duration-300 border border-[#FB6C01]/20 mt-0.5 flex-shrink-0">
                      <item.icon
                        size={16}
                        className="text-[#FB6C01] group-hover:text-white transition-colors duration-300"
                      />
                    </div>
                    {item.href ? (
                      <a
                        href={item.href}
                        onClick={() => {
                          if (item.href.startsWith("tel:")) {
                            trackPhoneCallClick("footer_contact", { phone_number: "+9779851068219", source_page: typeof window !== "undefined" ? window.location.pathname : "/" });
                          } else if (item.href.startsWith("mailto:")) {
                            trackEmailClick("footer_contact", { email: "info@hotelsherpasoul.com", source_page: typeof window !== "undefined" ? window.location.pathname : "/" });
                          }
                        }}
                        className="hover:underline text-sm font-medium break-words"
                      >
                        {item.label}
                      </a>
                    ) : (
                      <span className="text-sm font-medium break-words">
                        {item.label}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 4: Online Booking Platforms */}
            <div className="space-y-6">
              <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                <span className="w-1 h-6 bg-gradient-to-b from-[#FB6C01] to-transparent rounded-full"></span>
                {t("footer.otas.title", "Book on Top OTAs")}
              </h3>

              <div className="space-y-4">
                {/* QR Code Container */}
                <div className="bg-gradient-to-br from-slate-800/50 to-slate-700/30 p-5 rounded-xl border border-slate-700/50 backdrop-blur-sm">
                  <div className="text-center space-y-3">
                    {/* Clickable QR Code */}
                    <a
                      href="https://www.booking.com/hotel/np/hotel-sherpa-soul.html"
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Open Hotel Sherpa Soul on Booking.com"
                      className="block w-28 h-28 mx-auto bg-white rounded-lg p-2 shadow-lg hover:scale-105 transition-transform duration-200"
                    >
                      <div className="w-full h-full bg-gradient-to-br from-slate-900 to-slate-700 rounded flex items-center justify-center">
                        <img
                          src="/qr.webp"
                          alt="Booking.com QR Code - Scan to Book Hotel Sherpa Soul"
                          width="96"
                          height="96"
                          loading="lazy"
                          decoding="async"
                        />
                      </div>
                    </a>

                    {/* Direct OTA Action Buttons */}
                    <div className="space-y-2 pt-1">
                      {channels?.bookingCom?.enabled !== false && (
                        <a
                          href={channels?.bookingCom?.url || "https://www.booking.com/hotel/np/hotel-sherpa-soul.html"}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => trackOtaClick("booking_com", "footer")}
                          className="flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-blue-600/20 hover:bg-blue-600 text-blue-300 hover:text-white border border-blue-500/30 text-xs font-medium transition-all duration-200"
                        >
                          <Smartphone size={13} />
                          <span>{t("footer.otas.bookingCom", "Book on Booking.com")}</span>
                          <ExternalLink size={11} className="opacity-70" />
                        </a>
                      )}
                      {channels?.airbnb?.enabled !== false && (
                        <a
                          href={channels?.airbnb?.url || "https://www.airbnb.com/rooms/1760024961976448522"}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => trackOtaClick("airbnb", "footer")}
                          className="flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/30 text-xs font-medium transition-all duration-200"
                        >
                          <span>{t("footer.otas.airbnb", "Book on Airbnb")}</span>
                          <ExternalLink size={11} className="opacity-70" />
                        </a>
                      )}
                      {channels?.agoda?.enabled !== false && channels?.agoda?.url && (
                        <a
                          href={channels.agoda.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => trackOtaClick("agoda", "footer")}
                          className="flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-purple-600/20 hover:bg-purple-600 text-purple-300 hover:text-white border border-purple-500/30 text-xs font-medium transition-all duration-200"
                        >
                          <span>{t("footer.otas.agoda", "Book on Agoda")}</span>
                          <ExternalLink size={11} className="opacity-70" />
                        </a>
                      )}
                      {channels?.tripCom?.enabled !== false && (
                        <a
                          href={channels?.tripCom?.url || "https://www.trip.com/hotels/list?keyword=Hotel%20Sherpa%20Soul%20Kathmandu"}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => trackOtaClick("trip_com", "footer")}
                          className="flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-sky-600/20 hover:bg-sky-600 text-sky-300 hover:text-white border border-sky-500/30 text-xs font-medium transition-all duration-200"
                        >
                          <span>{t("footer.otas.tripCom", "Book on Trip.com")}</span>
                          <ExternalLink size={11} className="opacity-70" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Enhanced Bottom section */}
      <div style={{ backgroundColor: "#0f172a" }} className="relative border-t border-slate-700/50 bg-slate-900/80 backdrop-blur-sm">
        <div className="px-4 sm:px-6 lg:px-20 py-6">
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="text-xs sm:text-sm text-gray-400 flex items-center gap-2 text-center md:text-left">
              <span className="w-2 h-2 bg-[#FB6C01] rounded-full hidden sm:block"></span>
              {t("footer.copyright.prefix")} {new Date().getFullYear()}{" "}
              <span className="text-amber-400 font-semibold">
                {t("footer.copyright.hotelName")}
              </span>
              . {t("footer.copyright.suffix")}
            </div>

            {/* Enhanced legal links */}
            <div className="flex flex-wrap gap-4 sm:gap-6 text-xs sm:text-sm text-gray-400 items-center">
              <Link
                to="/privacy"
                className="hover:text-[#FB6C01] transition-colors duration-300 relative group"
              >
                {t("footer.legal.privacy", "Privacy Policy")}
                <span className="absolute bottom-0 left-0 w-0 h-px bg-[#FB6C01] group-hover:w-full transition-all duration-300"></span>
              </Link>
              <Link
                to="/terms"
                className="hover:text-[#FB6C01] transition-colors duration-300 relative group"
              >
                {t("footer.legal.terms", "Terms of Service")}
                <span className="absolute bottom-0 left-0 w-0 h-px bg-[#FB6C01] group-hover:w-full transition-all duration-300"></span>
              </Link>
              <Link
                to="/guest-guide"
                className="hover:text-[#FB6C01] transition-colors duration-300 relative group"
              >
                {t("footer.legal.guestGuide", "Guest Guide & House Rules")}
                <span className="absolute bottom-0 left-0 w-0 h-px bg-[#FB6C01] group-hover:w-full transition-all duration-300"></span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  if (typeof window !== "undefined") {
                    window.dispatchEvent(new CustomEvent("open-cookie-preferences"));
                  }
                }}
                className="hover:text-[#FB6C01] transition-colors duration-300 relative group text-left cursor-pointer"
              >
                {t("footer.legal.cookies", "Cookie Preferences")}
                <span className="absolute bottom-0 left-0 w-0 h-px bg-[#FB6C01] group-hover:w-full transition-all duration-300"></span>
              </button>
              <Link
                to="/cms"
                className="hover:text-amber-400 text-slate-400 hover:opacity-100 transition-colors duration-300 relative group flex items-center gap-1 text-[11px]"
                title="Website CMS & SEO Admin Portal"
              >
                <Lock size={11} className="text-amber-400/70" />
                <span>{t("footer.legal.cms", "CMS Portal")}</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
