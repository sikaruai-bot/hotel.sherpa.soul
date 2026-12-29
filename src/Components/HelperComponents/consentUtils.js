export const CONSENT_STORAGE_KEY = "hss_cookie_consent";

// EEA + EFTA (IS, LI, NO) + UK (GB) + Switzerland (CH) IANA timezones
const STRICT_CONSENT_TIMEZONES = new Set([
  "Europe/Vienna", "Europe/Brussels", "Europe/Sofia", "Europe/Zagreb",
  "Asia/Nicosia", "Asia/Famagusta", "Europe/Nicosia", "Europe/Prague",
  "Europe/Copenhagen", "America/Nuuk", "America/Godthab", "America/Scoresbysund", "America/Thule", "Atlantic/Faroe",
  "Europe/Tallinn", "Europe/Helsinki", "Europe/Mariehamn",
  "Europe/Paris", "America/Cayenne", "America/Guadeloupe", "America/Martinique", "Indian/Mayotte", "Indian/Reunion", "America/Marigot", "America/St_Barthelemy",
  "Europe/Berlin", "Europe/Busingen", "Europe/Athens", "Europe/Budapest",
  "Europe/Dublin", "Europe/Rome", "Europe/Riga", "Europe/Vilnius",
  "Europe/Luxembourg", "Europe/Malta", "Europe/Amsterdam", "Europe/Warsaw",
  "Europe/Lisbon", "Atlantic/Azores", "Atlantic/Madeira", "Europe/Bucharest",
  "Europe/Bratislava", "Europe/Ljubljana", "Europe/Madrid", "Africa/Ceuta", "Atlantic/Canary",
  "Europe/Stockholm", "Atlantic/Reykjavik", "Europe/Vaduz",
  "Europe/Oslo", "Arctic/Longyearbyen", "Atlantic/Jan_Mayen",
  "Europe/London", "Europe/Belfast", "Europe/Guernsey", "Europe/Isle_of_Man", "Europe/Jersey", "Europe/Gibraltar",
  "Europe/Zurich",
]);

export const isStrictConsentRegion = () => {
  if (typeof window === "undefined") return true;
  if (typeof window.__hssStrictConsentRegion === "boolean") {
    return window.__hssStrictConsentRegion;
  }
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    // Fail closed to stricter denied default when region/timezone is missing or generic (e.g. UTC/Etc)
    if (!tz || tz === "UTC" || tz === "GMT" || tz.startsWith("Etc/")) {
      return true;
    }
    return STRICT_CONSENT_TIMEZONES.has(tz);
  } catch (_e) {
    return true;
  }
};

export const getStoredConsent = () => {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(CONSENT_STORAGE_KEY);
  } catch (_e) {
    return null;
  }
};

export const hasAnalyticsConsent = () => {
  const consent = getStoredConsent();
  if (consent === "all" || consent === "analytics") return true;
  if (consent === "essential") return false;
  return !isStrictConsentRegion();
};

export const hasMarketingConsent = () => {
  const consent = getStoredConsent();
  if (consent === "all" || consent === "analytics") return true;
  if (consent === "essential") return false;
  return !isStrictConsentRegion();
};
