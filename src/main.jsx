import { startTransition } from "react";
import { hydrateRoot, createRoot } from "react-dom/client";
import "./index.css";
import App, { preloadRoute } from "./App.jsx";
import { BrowserRouter } from "react-router-dom";
import "./i18n.js";

const rootElement = document.getElementById("root");
if (rootElement) {
  const appElement = (
    <BrowserRouter>
      <App />
    </BrowserRouter>
  );

  if (rootElement.hasChildNodes()) {
    let hydrated = false;
    let scrollFallbackTimer = null;
    const interactionEvents = ["touchstart", "pointerdown", "pointermove", "mousemove", "keydown", "click"];

    const cleanupListeners = () => {
      interactionEvents.forEach((evt) => {
        window.removeEventListener(evt, triggerHydration);
      });
      window.removeEventListener("scrollend", triggerHydration);
      window.removeEventListener("scroll", onScrollFallback);
    };

    const runHydration = () => {
      startTransition(() => {
        hydrateRoot(rootElement, appElement, {
          onRecoverableError(error) {
            if (process.env.NODE_ENV !== "production") {
              console.warn("Hydration notice:", error?.message || error);
            }
          },
        });
      });

      // Preload BookingModal chunk during idle so booking CTA opens instantaneously
      if ("requestIdleCallback" in window) {
        window.requestIdleCallback(() => {
          import("./Components/HelperComponents/BookingModal").catch(() => { });
        }, { timeout: 2500 });
      }
    };

    const triggerHydration = async (evt) => {
      if (hydrated) return;
      hydrated = true;
      cleanupListeners();

      // Yield past input frame before hydrating when triggered by a tap/click so INP stays < 200ms
      const isDirectTap = evt && (evt.type === "touchstart" || evt.type === "pointerdown" || evt.type === "click");
      if (isDirectTap) {
        if ("scheduler" in window && "yield" in window.scheduler) {
          await window.scheduler.yield();
        } else {
          await new Promise((resolve) => setTimeout(resolve, 0));
        }
        try {
          await preloadRoute(window.location.pathname);
        } catch (e) { }
      } else if (evt) {
        // Non-tap pointer/keyboard/scroll interaction: hydrate immediately so links/CTAs attach
        // before an upcoming click while warming the active route chunk in parallel.
        preloadRoute(window.location.pathname).catch(() => { });
      } else {
        // Idle timer path: ensure active route chunk is resolved before hydrateRoot
        try {
          await preloadRoute(window.location.pathname);
        } catch (e) { }
      }
      runHydration();
    };

    const onScrollFallback = () => {
      clearTimeout(scrollFallbackTimer);
      scrollFallbackTimer = setTimeout(() => triggerHydration(), 120);
    };

    // Attach interaction listeners for proactive / yielded responsive hydration
    interactionEvents.forEach((evt) => {
      window.addEventListener(evt, triggerHydration, { once: true, passive: true });
    });
    if ("onscrollend" in window) {
      window.addEventListener("scrollend", triggerHydration, { once: true, passive: true });
    } else {
      window.addEventListener("scroll", onScrollFallback, { passive: true });
    }

    // Idle hydration ~2100-2450 ms after load; prewarm route chunk at 1750 ms (after FCP/CSS settle)
    if (typeof window !== "undefined") {
      const prewarmRoute = () => {
        preloadRoute(window.location.pathname).catch(() => { });
      };
      const scheduleIdle = () => {
        if ("requestIdleCallback" in window) {
          window.requestIdleCallback(() => triggerHydration(), { timeout: 350 });
        } else {
          setTimeout(() => triggerHydration(), 250);
        }
      };

      if (document.readyState === "complete") {
        setTimeout(prewarmRoute, 1750);
        setTimeout(scheduleIdle, 2100);
      } else {
        window.addEventListener("load", () => {
          setTimeout(prewarmRoute, 1750);
          setTimeout(scheduleIdle, 2100);
        }, { once: true });
      }
    }
  } else {
    createRoot(rootElement).render(appElement);
  }
}
