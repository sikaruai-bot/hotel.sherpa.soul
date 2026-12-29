import { useState, useEffect } from "react";
import {
  getUsdToNprRate,
  getCachedRate,
  EMERGENCY_FALLBACK_RATE,
  formatNprApprox,
  formatFullPriceDisplay,
} from "../Services/exchangeRateService";

export function useExchangeRate() {
  const [rate, setRate] = useState(() => {
    const cached = getCachedRate();
    return cached !== null ? cached : EMERGENCY_FALLBACK_RATE;
  });

  useEffect(() => {
    let isMounted = true;
    const cached = getCachedRate();

    // Defer background exchange rate refresh past hydration so it never causes cascading re-renders on mount
    if (cached === null) {
      let idleId;
      const runFetch = () => {
        getUsdToNprRate()
          .then((fetchedRate) => {
            if (isMounted && fetchedRate !== EMERGENCY_FALLBACK_RATE) {
              setRate(fetchedRate);
            }
          })
          .catch(() => {});
      };

      const timerId = setTimeout(() => {
        if (typeof window !== "undefined" && typeof window.requestIdleCallback === "function") {
          idleId = window.requestIdleCallback(runFetch, { timeout: 2000 });
        } else {
          runFetch();
        }
      }, 4500);

      return () => {
        isMounted = false;
        clearTimeout(timerId);
        if (idleId && typeof window !== "undefined" && window.cancelIdleCallback) {
          window.cancelIdleCallback(idleId);
        }
      };
    }

    return () => {
      isMounted = false;
    };
  }, []);

  return {
    rate,
    loading: false,
    formatNpr: (usdAmount) => formatNprApprox(usdAmount, rate),
    formatFullDisplay: (usdAmount) => formatFullPriceDisplay(usdAmount, rate),
  };
}
