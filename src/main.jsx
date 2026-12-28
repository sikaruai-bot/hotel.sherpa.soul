import { startTransition } from "react";
import { hydrateRoot, createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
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
          import("./Components/HelperComponents/BookingModal").catch(() => {});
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

    // If interaction bootstrap already captured user activity, hydrate immediately (yielded)
    if (typeof window !== "undefined" && window.__appInteractionTriggered) {
      triggerHydration();
    }

    // Idle hydration ~1500-2500 ms after load so React is ready before typical user taps
    if (typeof window !== "undefined") {
      const scheduleIdle = () => {
        if ("requestIdleCallback" in window) {
          window.requestIdleCallback(() => triggerHydration(), { timeout: 1000 });
        } else {
          setTimeout(() => triggerHydration(), 500);
        }
      };

      if (document.readyState === "complete") {
        setTimeout(scheduleIdle, 1500);
      } else {
        window.addEventListener("load", () => {
          setTimeout(scheduleIdle, 1500);
        }, { once: true });
      }
    }
  } else {
    createRoot(rootElement).render(appElement);
  }
}
