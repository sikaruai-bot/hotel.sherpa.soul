/**
 * Real-User Core Web Vitals telemetry (loaded lazily after page load & idle).
 * Uses web-vitals/attribution to report INP, LCP, and TTFB with target/element attribution to GA4.
 */
let initialized = false;

function getAttributionTarget(metric) {
  const attr = metric?.attribution || {};
  if (metric.name === "INP") {
    return attr.interactionTarget || attr.longestScript?.entry?.sourceURL || "";
  }
  if (metric.name === "LCP") {
    return attr.target || attr.url || "";
  }
  if (metric.name === "TTFB") {
    return attr.navigationEntry?.name || (typeof window !== "undefined" ? window.location.pathname : "/");
  }
  return "";
}

function sendToGA4(metric) {
  if (typeof window === "undefined") return;
  try {
    if (localStorage.getItem("hss_cookie_consent") === "essential") return;
  } catch (e) {}

  if (typeof window.gtag !== "function") return;

  const attr = metric.attribution || {};
  const target = getAttributionTarget(metric);

  const params = {
    metric_name: metric.name,
    metric_value: Math.round(metric.value),
    metric_delta: Math.round(metric.delta),
    metric_rating: metric.rating,
    metric_id: metric.id,
    debug_target: String(target).slice(0, 120),
    vitals_path: window.location.pathname || "/",
  };

  if (metric.name === "INP") {
    if (attr.interactionType) params.interaction_type = attr.interactionType;
    if (attr.loadState) params.load_state = attr.loadState;
    if (typeof attr.inputDelay === "number") params.input_delay = Math.round(attr.inputDelay);
    if (typeof attr.processingDuration === "number") params.processing_duration = Math.round(attr.processingDuration);
    if (typeof attr.presentationDelay === "number") params.presentation_delay = Math.round(attr.presentationDelay);
  } else if (metric.name === "LCP") {
    if (attr.url) params.lcp_url = String(attr.url).slice(0, 120);
    if (typeof attr.timeToFirstByte === "number") params.lcp_ttfb = Math.round(attr.timeToFirstByte);
    if (typeof attr.resourceLoadDelay === "number") params.lcp_resource_delay = Math.round(attr.resourceLoadDelay);
    if (typeof attr.resourceLoadDuration === "number") params.lcp_resource_duration = Math.round(attr.resourceLoadDuration);
    if (typeof attr.elementRenderDelay === "number") params.lcp_render_delay = Math.round(attr.elementRenderDelay);
  } else if (metric.name === "TTFB") {
    if (typeof attr.waitingDuration === "number") params.ttfb_waiting = Math.round(attr.waitingDuration);
    if (typeof attr.dnsDuration === "number") params.ttfb_dns = Math.round(attr.dnsDuration);
    if (typeof attr.connectionDuration === "number") params.ttfb_conn = Math.round(attr.connectionDuration);
    if (typeof attr.requestDuration === "number") params.ttfb_req = Math.round(attr.requestDuration);
  }

  window.gtag("event", "web_vitals", params);
}

export function initWebVitals() {
  if (typeof window === "undefined" || initialized) return;
  initialized = true;

  const loadAndReport = () => {
    import("web-vitals/attribution")
      .then(({ onINP, onLCP, onTTFB }) => {
        onINP(sendToGA4);
        onLCP(sendToGA4);
        onTTFB(sendToGA4);
      })
      .catch(() => {});
  };

  const scheduleIdle = () => {
    if (typeof window.requestIdleCallback === "function") {
      window.requestIdleCallback(loadAndReport, { timeout: 3000 });
    } else {
      setTimeout(loadAndReport, 2000);
    }
  };

  if (document.readyState === "complete") {
    scheduleIdle();
  } else {
    window.addEventListener("load", scheduleIdle, { once: true });
  }
}
