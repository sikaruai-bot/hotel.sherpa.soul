import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  initializeMetaPixel,
  trackMetaEvent,
  trackWhatsAppClick,
  trackPhoneClick,
  trackEmailClick,
} from "./pixelEvents";
import { useCMS } from "../../Context/CMSContext";
import { getStoredConsent, hasAnalyticsConsent, hasMarketingConsent } from "../HelperComponents/consentUtils";

let lastMetaPageView =
  typeof window !== "undefined"
    ? `${window.location.pathname}${window.location.search}`
    : "";
let lastGaPageView =
  typeof window !== "undefined"
    ? `${window.location.pathname}${window.location.search}`
    : "";
let lastCheckoutPage = "";

export default function MetaPixel() {
  const location = useLocation();
  const { seo } = useCMS();
  const [consent, setConsent] = useState(() => getStoredConsent());

  const ga4Id = seo?.analytics?.ga4Id || import.meta.env.VITE_GA4_ID || "";
  const metaPixelId =
    import.meta.env.VITE_META_PIXEL_ID || seo?.analytics?.metaPixelId || "1022329224109595";

  // Listen for consent updates from CookieConsent component
  useEffect(() => {
    const handleConsentUpdate = (e) => {
      const newConsent = e.detail?.type || getStoredConsent();
      setConsent(newConsent);
    };

    window.addEventListener("cookie-consent-updated", handleConsentUpdate);
    return () => window.removeEventListener("cookie-consent-updated", handleConsentUpdate);
  }, []);

  // Dynamic Meta Pixel & GA4 initialization and SPA PageView tracking
  useEffect(() => {
    const _consent = consent;
    const isMarketingGranted = hasMarketingConsent();
    const isAnalyticsGranted = hasAnalyticsConsent();
    const page = `${location.pathname}${location.search}`;

    if (isMarketingGranted) {
      initializeMetaPixel(metaPixelId);
      if (typeof window !== "undefined" && window.fbq) {
        window.fbq("consent", "grant");
      }

      // Fire PageView on SPA route transitions
      if (lastMetaPageView !== page && typeof window !== "undefined" && window.fbq) {
        window.fbq("track", "PageView");
        lastMetaPageView = page;
      }
    } else if (typeof window !== "undefined" && window.fbq) {
      window.fbq("consent", "revoke");
    }

    // Google Analytics 4 SPA PageView
    if (isAnalyticsGranted && typeof window.gtag === "function" && ga4Id) {
      if (lastGaPageView !== page) {
        window.gtag("event", "page_view", {
          page_path: page,
          page_location: window.location.href,
          page_title: document.title,
        });
        lastGaPageView = page;
      }
    }

    const isCheckout =
      location.pathname === "/book-now" ||
      location.pathname.startsWith("/book/");

    if (isCheckout && lastCheckoutPage !== page && isMarketingGranted) {
      trackMetaEvent("Lead", {
        content_name: "Booking Form Start",
        content_category: "hotel_booking",
      });
      trackMetaEvent("InitiateCheckout", {
        content_category: "hotel_booking",
      });
      lastCheckoutPage = page;
    } else if (!isCheckout) {
      lastCheckoutPage = "";
    }
  }, [location.pathname, location.search, metaPixelId, ga4Id, consent]);

  // Fallback Google Analytics 4 (GA4) Script & Global gtag Injection (only when index.html did not already initialize it)
  useEffect(() => {
    const isAnalyticsGranted = hasAnalyticsConsent();
    if (!ga4Id || !isAnalyticsGranted) return;

    window.dataLayer = window.dataLayer || [];
    if (!window.gtag) {
      window.gtag = function () {
        window.dataLayer.push(arguments);
      };
    }

    if (window.__hssGa4Managed) {
      return;
    }

    const existingScript =
      document.getElementById("ga4-gtag-script") ||
      document.querySelector(`script[src*="googletagmanager.com/gtag/js?id=${ga4Id}"]`);

    if (!existingScript) {
      let timerId;
      let idleId;
      const loadGtagScript = () => {
        if (
          document.getElementById("ga4-gtag-script") ||
          document.querySelector(`script[src*="googletagmanager.com/gtag/js?id=${ga4Id}"]`)
        ) {
          return;
        }
        const script = document.createElement("script");
        script.id = "ga4-gtag-script";
        script.async = true;
        script.fetchPriority = "low";
        script.src = `https://www.googletagmanager.com/gtag/js?id=${ga4Id}`;
        document.head.appendChild(script);

        window.gtag("js", new Date());
        window.gtag("config", ga4Id);
      };

      const scheduleIdle = () => {
        if (typeof window.requestIdleCallback === "function") {
          idleId = window.requestIdleCallback(loadGtagScript, { timeout: 1000 });
        } else {
          loadGtagScript();
        }
      };

      const startTimer = () => {
        timerId = setTimeout(scheduleIdle, 3000);
      };

      if (document.readyState === "complete") {
        startTimer();
      } else {
        window.addEventListener("load", startTimer, { once: true });
      }

      return () => {
        clearTimeout(timerId);
        window.removeEventListener("load", startTimer);
        if (idleId && typeof window.cancelIdleCallback === "function") {
          window.cancelIdleCallback(idleId);
        }
      };
    }
  }, [ga4Id, consent]);

  // Track user engagement clicks (WhatsApp, Phone, Email)
  useEffect(() => {
    const trackContactClick = (event) => {
      if (!hasAnalyticsConsent()) return;

      const link = event.target.closest("a");
      if (!link) return;

      const rawAttrHref = (link.getAttribute("href") || "").trim();
      const resolvedHref = (link.href || rawAttrHref).trim();
      const lowerRawHref = rawAttrHref.toLowerCase();

      if (lowerRawHref.startsWith("mailto:")) {
        const rawEmail = rawAttrHref.replace(/^mailto:/i, "").trim();
        trackEmailClick("link_click", {
          email: rawEmail,
          click_url: resolvedHref,
          page_path: window.location.pathname || "/",
          transport_type: "beacon",
        });
      } else if (
        resolvedHref.includes("wa.me/") ||
        resolvedHref.includes("whatsapp.com/") ||
        resolvedHref.includes("api.whatsapp.com/")
      ) {
        trackWhatsAppClick("link_click", {
          click_url: resolvedHref,
          page_path: window.location.pathname || "/",
          transport_type: "beacon",
        });
      } else if (lowerRawHref.startsWith("tel:")) {
        const rawPhone = rawAttrHref.replace(/^tel:/i, "").trim();
        trackPhoneClick("link_click", {
          phone_number: rawPhone,
          click_url: resolvedHref,
          page_path: window.location.pathname || "/",
          transport_type: "beacon",
        });
      }
    };

    document.addEventListener("click", trackContactClick);
    return () => document.removeEventListener("click", trackContactClick);
  }, []);

  return null;
}
