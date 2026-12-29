import { getStoredConsent, hasMarketingConsent } from "../HelperComponents/consentUtils";

const envPixelId = typeof import.meta !== "undefined" && import.meta.env ? import.meta.env.VITE_META_PIXEL_ID : null;
const DEFAULT_META_PIXEL_IDS = envPixelId ? [envPixelId] : ["1022329224109595"];
const initializedPixelIds = new Set();
const recentEventDispatches = new Map();
const completedTransactions = new Set();
let eventSequence = 0;

const DEDUP_WINDOW_MS = 1500;
const DEDUP_EVENT_NAMES = new Set([
  "booking_click",
  "begin_booking",
  "whatsapp_click",
  "phone_call_click",
  "email_click",
  "review_submit",
  "contact",
  "generate_lead",
]);

function generateEventId() {
  eventSequence += 1;
  return `hss_${Date.now().toString(36)}_${eventSequence}_${Math.random().toString(36).slice(2, 6)}`;
}

function shouldSkipDuplicate(dedupKey) {
  const now = Date.now();
  const prevTs = recentEventDispatches.get(dedupKey);
  if (prevTs && now - prevTs < DEDUP_WINDOW_MS) {
    return true;
  }
  recentEventDispatches.set(dedupKey, now);
  return false;
}

export const isDebugMode = () => {
  if (typeof window === "undefined") return false;
  try {
    const hostname = window.location.hostname;
    if (hostname === "localhost" || hostname === "127.0.0.1" || hostname.endsWith(".local")) {
      return true;
    }
    if (window.location.search && window.location.search.includes("debug_ga4=true")) {
      return true;
    }
    if (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.DEV) {
      return true;
    }
    if (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.VITE_GA4_DEBUG === "true") {
      return true;
    }
  } catch (e) {}
  return false;
};


const getConsent = () => getStoredConsent();

export const initializeMetaPixel = (customPixelId) => {
  if (typeof window === "undefined") return;

  // Keep Meta Pixel revoked for explicit "essential" opt-outs or unconsented strict-region visits
  if (!hasMarketingConsent()) {
    return;
  }

  ((f, b, e, v, n, t, s) => {
    if (f.fbq) return;
    n = f.fbq = function (...args) {
      n.callMethod ? n.callMethod(...args) : n.queue.push(args);
    };
    if (!f._fbq) f._fbq = n;
    n.push = n;
    n.loaded = true;
    n.version = "2.0";
    n.queue = [];
    t = b.createElement(e);
    t.async = true;
    t.src = v;
    s = b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t, s);
  })(
    window,
    document,
    "script",
    "https://connect.facebook.net/en_US/fbevents.js"
  );

  if (window.fbq) {
    window.fbq("consent", "grant");
    const targets = customPixelId
      ? Array.isArray(customPixelId)
        ? customPixelId
        : [customPixelId, ...DEFAULT_META_PIXEL_IDS]
      : DEFAULT_META_PIXEL_IDS;

    targets.forEach((id) => {
      if (!initializedPixelIds.has(id)) {
        window.fbq("init", id);
        initializedPixelIds.add(id);
      }
    });
  }
};

// Unified tracking function for Meta Pixel, Google Analytics 4, and Google Tag Manager
const STANDARD_META_EVENTS = [
  "PageView",
  "InitiateCheckout",
  "Lead",
  "Purchase",
  "Contact",
  "ViewContent",
  "Search",
  "AddToCart",
  "CompleteRegistration",
];

const GA4_EVENT_MAP = {
  PageView: "page_view",
  InitiateCheckout: "begin_booking",
  begin_booking: "begin_booking",
  booking_click: "booking_click",
  Lead: "generate_lead",
  Purchase: "purchase",
  purchase: "purchase",
  booking_completed: "booking_completed",
  booking_confirmed: "booking_completed",
  Contact: "contact",
  ViewContent: "view_room",
  view_room: "view_room",
  WhatsAppClick: "whatsapp_click",
  whatsapp_click: "whatsapp_click",
  PhoneClick: "phone_call_click",
  phone_click: "phone_call_click",
  phone_call_click: "phone_call_click",
  EmailClick: "email_click",
  email_click: "email_click",
  review_submit: "review_submit",
  OtaClick: "ota_click",
  ota_click: "ota_click",
  GoogleMapsClick: "maps_click",
  ContactFormSubmit: "form_submit",
  BookingFormSubmit: "booking_submit",
  booking_submit: "booking_submit",
};

export const trackEvent = (eventName, parameters = {}) => {
  if (typeof window === "undefined") return;
  const consent = getConsent();
  if (consent === "essential") return;

  const gaEventName = GA4_EVENT_MAP[eventName] || eventName;

  // Deduplicate rapid double-triggers (e.g. React onClick + document bubble listener)
  if (DEDUP_EVENT_NAMES.has(gaEventName)) {
    const channelSuffix = gaEventName === "contact" && parameters?.channel ? `:${parameters.channel}` : "";
    if (shouldSkipDuplicate(`${gaEventName}${channelSuffix}`)) {
      return;
    }
  }

  const eventId = parameters.event_id || generateEventId();
  const currentPath = window.location.pathname || "/";
  const enrichedParams = {
    page_type: currentPath === "/" ? "home" : currentPath.replace(/^\//, ""),
    event_id: eventId,
    ...parameters,
  };

  // 1. Meta / Facebook Pixel
  if (hasMarketingConsent()) {
    initializeMetaPixel();
    if (window.fbq) {
      if (STANDARD_META_EVENTS.includes(eventName)) {
        window.fbq("track", eventName, enrichedParams, { eventID: eventId });
      } else {
        window.fbq("trackCustom", eventName, enrichedParams, { eventID: eventId });
      }
    }
  }

  // 2. Google Tag Manager / GA4 dataLayer
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event: eventName,
    timestamp: new Date().toISOString(),
    ...enrichedParams,
  });

  // 3. Google Analytics 4 (gtag.js) direct dispatch
  if (typeof window.gtag === "function") {
    window.gtag("event", gaEventName, enrichedParams);
  }
};

export const scheduleAfterInteraction = (callback) => {
  if (typeof callback !== "function") return;
  if (typeof window !== "undefined" && typeof window.requestAnimationFrame === "function") {
    window.requestAnimationFrame(() => {
      if (typeof queueMicrotask === "function") {
        queueMicrotask(callback);
      } else {
        callback();
      }
    });
  } else if (typeof queueMicrotask === "function") {
    queueMicrotask(callback);
  } else {
    callback();
  }
};

// Backward compatibility alias
export const trackMetaEvent = trackEvent;

// Specific conversion tracking helpers for GA4, GTM & Meta Pixel
export const trackBookingCompleted = ({
  room_type,
  check_in_date,
  check_out_date,
  value,
  currency = "USD",
  booking_id,
  transaction_id,
  ...extra
} = {}) => {
  if (typeof window === "undefined") return;
  const currentPath = window.location.pathname || "/";
  const numValue = Number(value) || 0;
  const refId = String(booking_id || transaction_id || `HSS-${Date.now().toString().slice(-6)}`);
  if (completedTransactions.has(refId)) {
    return;
  }
  completedTransactions.add(refId);
  const eventId = `purchase_${refId}`;
  const roomTypeStr = String(room_type || "Deluxe Room");

  const bookingParams = {
    room_type: roomTypeStr,
    check_in_date: String(check_in_date || ""),
    check_out_date: String(check_out_date || ""),
    value: numValue,
    currency,
    booking_id: refId,
    transaction_id: refId,
    event_id: eventId,
    page_path: currentPath,
    ...(isDebugMode() ? { ...(isDebugMode() ? { debug_mode: true } : {}), } : {}),
    ...extra,
  };

  console.log("[Analytics] Firing trackBookingCompleted:", {
    refId,
    value: numValue,
    currency,
    room_type: roomTypeStr,
    bookingParams,
  });

  // 1. Google Tag Manager / GA4 dataLayer event
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event: "booking_completed",
    timestamp: new Date().toISOString(),
    ecommerce: {
      transaction_id: refId,
      value: numValue,
      currency,
      items: [
        {
          item_name: roomTypeStr,
          price: numValue,
          quantity: Number(extra.number_of_rooms) || 1,
        },
      ],
    },
    ...bookingParams,
  });

  // 2. Direct GA4 gtag dispatch
  if (typeof window.gtag === "function") {
    window.gtag("event", "booking_completed", bookingParams);
    // Also dispatch standard purchase for GA4 monetization reports & DebugView
    window.gtag("event", "purchase", {
      transaction_id: refId,
      value: numValue,
      currency,
      ...(isDebugMode() ? { debug_mode: true } : {}),
      items: [
        {
          item_name: roomTypeStr,
          price: numValue,
          quantity: Number(extra.number_of_rooms) || 1,
        },
      ],
    });
  } else if (typeof window.dataLayer !== "undefined") {
    window.dataLayer.push([
      "event",
      "booking_completed",
      bookingParams,
    ]);
    window.dataLayer.push([
      "event",
      "purchase",
      {
        transaction_id: refId,
        value: numValue,
        currency,
        ...(isDebugMode() ? { debug_mode: true } : {}),
        items: [
          {
            item_name: roomTypeStr,
            price: numValue,
            quantity: Number(extra.number_of_rooms) || 1,
          },
        ],
      },
    ]);
  }

  // 3. Meta Pixel Purchase (calls fbq with value, currency: 'USD', transaction_id)
  if (hasMarketingConsent()) {
    initializeMetaPixel();
    if (typeof window.fbq === "function") {
      window.fbq("track", "Purchase", {
        value: numValue,
        currency: currency || "USD",
        transaction_id: refId,
        content_name: roomTypeStr,
        content_type: "product",
        contents: [
          {
            id: refId,
            quantity: Number(extra.number_of_rooms) || 1,
            item_price: numValue,
          },
        ],
      });
      console.log("[Analytics] Meta Pixel fbq('track', 'Purchase') sent successfully", {
        value: numValue,
        currency: currency || "USD",
        transaction_id: refId,
      });
    } else {
      console.warn("[Analytics] window.fbq is not available on window during trackBookingCompleted");
    }
  }
};

export const trackBookingClick = (entryPoint = "direct", extra = {}) => {
  const currentPath = typeof window !== "undefined" ? window.location.pathname || "/" : "/";
  const params = {
    source_page: currentPath,
    entry_point: entryPoint,
    cta_location: extra.cta_location || entryPoint,
    cta_text: extra.cta_text || "Book Now",
    room_type: extra.room_type || extra.room_name || undefined,
    room_id: extra.room_id || undefined,
    price: extra.price ? Number(extra.price) : undefined,
    currency: "USD",
    ...(isDebugMode() ? { debug_mode: true } : {}),
    ...extra,
  };

  // Meta Pixel
  trackEvent("InitiateCheckout", {
    content_category: "hotel_booking",
    ...params,
  });

  // GA4 Key Event: booking_click
  trackEvent("booking_click", params);
};

export const trackWhatsAppClick = (entryPoint = "direct", extra = {}) => {
  const currentPath = typeof window !== "undefined" ? window.location.pathname || "/" : "/";
  const defaultClickUrl = "https://wa.me/9779818259472?text=Hi%20Hotel%20Sherpa%20Soul";
  const clickUrl = extra.click_url || extra.url || defaultClickUrl;

  const params = {
    source_page: currentPath,
    entry_point: entryPoint,
    click_url: clickUrl,
    cta_text: extra.cta_text || "WhatsApp",
    transport_type: "beacon",
    ...(isDebugMode() ? { debug_mode: true } : {}),
    ...extra,
  };

  // Meta Pixel
  trackEvent("Contact", {
    channel: "whatsapp",
    ...params,
  });

  // GA4 Key Event: whatsapp_click
  trackEvent("whatsapp_click", params);
};

export const trackPhoneCallClick = (entryPoint = "direct", extra = {}) => {
  const currentPath = typeof window !== "undefined" ? window.location.pathname || "/" : "/";
  const defaultPhone = "+9779851068219";
  const rawNumber = extra.phone_number || extra.phone || extra.phoneNumber || defaultPhone;
  const phoneNumber = String(rawNumber).replace(/^tel:/i, "").trim();

  const params = {
    source_page: currentPath,
    entry_point: entryPoint,
    phone_number: phoneNumber,
    cta_text: extra.cta_text || phoneNumber,
    transport_type: "beacon",
    ...(isDebugMode() ? { debug_mode: true } : {}),
    ...extra,
  };

  // Meta Pixel
  trackEvent("Contact", {
    channel: "phone",
    ...params,
  });

  // GA4 Key Event: phone_call_click
  trackEvent("phone_call_click", params);
};

export const trackPhoneClick = trackPhoneCallClick;

export const trackEmailClick = (entryPoint = "direct", extra = {}) => {
  const currentPath = typeof window !== "undefined" ? window.location.pathname || "/" : "/";
  const defaultEmail = "info@hotelsherpasoul.com";
  const rawEmail = extra.email || defaultEmail;
  const email = String(rawEmail).replace(/^mailto:/i, "").trim();

  const params = {
    source_page: currentPath,
    entry_point: entryPoint,
    email,
    cta_text: extra.cta_text || email,
    transport_type: "beacon",
    ...(isDebugMode() ? { debug_mode: true } : {}),
    ...extra,
  };

  // Meta Pixel
  trackEvent("Contact", {
    channel: "email",
    ...params,
  });

  // GA4 Key Event: email_click
  trackEvent("email_click", params);
};

export const trackReviewSubmit = (extra = {}) => {
  const currentPath = typeof window !== "undefined" ? window.location.pathname || "/" : "/reviews/new";
  const params = {
    source_page: currentPath,
    review_id: extra.review_id || undefined,
    rating: extra.rating || undefined,
    room_type: extra.room_type || undefined,
    stay_month: extra.stay_month || undefined,
    tags: extra.tags || [],
    has_text: Boolean(extra.has_text),
    ai_polished: Boolean(extra.ai_polished),
    ...(isDebugMode() ? { debug_mode: true } : {}),
    ...extra,
  };

  // Meta Pixel
  trackEvent("CompleteRegistration", {
    content_name: "Verified Guest Review",
    ...params,
  });

  // GA4 Key Event: review_submit
  trackEvent("review_submit", params);
};

export const trackOtaClick = (otaName, entryPoint = "footer", extra = {}) => {
  trackEvent("OtaClick", {
    ota_name: otaName,
    entry_point: entryPoint,
    cta_location: entryPoint,
    ...extra,
  });
  trackEvent("ota_click", {
    ota_name: otaName,
    entry_point: entryPoint,
    cta_location: entryPoint,
    ...extra,
  });
};

export const trackMapsClick = (entryPoint) => {
  trackEvent("ViewContent", {
    content_category: "google_maps",
    entry_point: entryPoint,
  });
};

export const trackContactFormSubmit = (data = {}) => {
  trackEvent("Lead", {
    form_type: "contact_form",
    ...data,
  });
};

export const trackBookingFormSubmit = (data = {}) => {
  trackEvent("booking_submit", {
    form_type: "direct_booking_form",
    ...data,
  });
};
