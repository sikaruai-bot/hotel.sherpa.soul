import React, { Suspense } from "react";
import HomeHero from "./HomeHero";
import HomeDirectOffer from "./HomeDirectOffer";
import HomeStats from "./HomeStats";
import HomeRooms from "./HomeRooms";
import HomeFacilities from "./HomeFacilities";
import HomeLocation from "./HomeLocation";
import HomeTrekkers from "./HomeTrekkers";
import HomeGoogleReviews from "./HomeGoogleReviews";
import HomeFAQ from "./HomeFAQ";
import HomeBookingCTA from "./HomeBookingCTA";

/**
 * Homepage Structure (Ordered strictly per Hotel SEO & Conversion Architecture):
 * 1. Hero section (HomeHero)
 * 2. Direct booking offer (HomeDirectOffer)
 * 3. Why stay at Hotel Sherpa Soul (HomeStats)
 * 4. Room types (HomeRooms)
 * 5. Hotel facilities and services (HomeFacilities)
 * 6. Location and nearby attractions (HomeLocation)
 * 7. Trekker-friendly services (HomeTrekkers)
 * 8. Guest reviews (HomeGoogleReviews)
 * 9. FAQ section (HomeFAQ)
 * 10. Final booking CTA (HomeBookingCTA)
 * 11. Footer is rendered by the global Layout wrapper
 */
export default function HomeMain() {
  return (
    <div className="overflow-x-hidden">
      {/* 1. Hero Section — above the fold, eagerly loaded */}
      <HomeHero />

      {/* 2. Direct Booking Offer */}
      <div className="cv-auto-sm">
        <HomeDirectOffer />
      </div>

      {/* 3. Why Stay at Hotel Sherpa Soul */}
      <div className="cv-auto-md">
        <HomeStats />
      </div>

      {/* 4–10. Below the fold sections — isolated in Suspense so any SSR template diff recovers below Hero */}
      <Suspense fallback={null}>
        <div className="cv-auto-lg">
          <HomeRooms />
        </div>

        <div className="cv-auto-lg">
          <HomeFacilities />
        </div>

        <div className="cv-auto-md">
          <HomeLocation />
        </div>

        <div className="cv-auto-md">
          <HomeTrekkers />
        </div>

        <div className="cv-auto-md">
          <HomeGoogleReviews />
        </div>

        <div className="cv-auto-md">
          <HomeFAQ />
        </div>

        <div className="cv-auto-sm">
          <HomeBookingCTA />
        </div>
      </Suspense>
    </div>
  );
}
