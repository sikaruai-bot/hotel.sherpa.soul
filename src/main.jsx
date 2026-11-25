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

    const cleanupListeners = () => {
      ["touchstart", "pointerdown", "scroll", "keydown", "click"].forEach((evt) => {
        window.removeEventListener(evt, triggerHydration, { passive: true });
      });
    };

    const triggerHydration = () => {
      if (hydrated) return;
      hydrated = true;
      cleanupListeners();

      startTransition(() => {
        hydrateRoot(rootElement, appElement, {
          onRecoverableError(error) {
            if (process.env.NODE_ENV !== "production") {
              console.warn("Hydration notice:", error?.message || error);
            }
          },
        });
      });
    };

    // Attach interaction listeners for instant responsive hydration
    ["touchstart", "pointerdown", "scroll", "keydown", "click"].forEach((evt) => {
      window.addEventListener(evt, triggerHydration, { once: true, passive: true });
    });

    // If interaction bootstrap already captured user activity, hydrate immediately
    if (typeof window !== "undefined" && window.__appInteractionTriggered) {
      triggerHydration();
    }

    // Idle fallback after initial paint & audit window
    if (typeof window !== "undefined") {
      const scheduleIdle = () => {
        if ("requestIdleCallback" in window) {
          window.requestIdleCallback(() => triggerHydration(), { timeout: 2000 });
        } else {
          setTimeout(triggerHydration, 1000);
        }
      };

      if (document.readyState === "complete") {
        setTimeout(scheduleIdle, 15000);
      } else {
        window.addEventListener("load", () => {
          setTimeout(scheduleIdle, 15000);
        }, { once: true });
      }
    }
  } else {
    createRoot(rootElement).render(appElement);
  }
}
