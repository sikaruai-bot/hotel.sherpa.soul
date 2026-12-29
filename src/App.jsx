import React, { Suspense, lazy } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { CMSProvider } from "./Context/CMSContext";

function lazyWithPreload(loader) {
  let Loaded = null;
  let promise = null;
  const LazyComp = lazy(() => {
    if (!promise) {
      promise = loader().then((mod) => {
        Loaded = mod.default || mod;
        return mod;
      });
    }
    return promise;
  });

  function PreloadableComponent(props) {
    if (Loaded) {
      return <Loaded {...props} />;
    }
    return <LazyComp {...props} />;
  }

  PreloadableComponent.preload = async () => {
    if (Loaded) return;
    if (!promise) {
      promise = loader().then((mod) => {
        Loaded = mod.default || mod;
        return mod;
      });
    }
    await promise;
  };

  PreloadableComponent.isLoaded = () => Boolean(Loaded);

  return PreloadableComponent;
}

const HomePage = lazyWithPreload(() => import("./Pages/HomePage"));
const RoomsPage = lazyWithPreload(() => import("./Pages/RoomsPage"));
const BookNowPage = lazyWithPreload(() => import("./Pages/BookNowPage"));

// Code-split secondary routes to shrink initial JS bundle size and minimize Total Blocking Time (TBT)
const AboutPage = lazyWithPreload(() => import("./Pages/AboutPage"));
const ServicesPage = lazyWithPreload(() => import("./Pages/ServicesPage"));
const ContactPage = lazyWithPreload(() => import("./Pages/ContactPage"));
const FullGallery = lazyWithPreload(() => import("./Pages/FullGallery"));
const RoomDetails = lazyWithPreload(() => import("./Components/RoomsComponents/RoomDetails"));
const BlogPage = lazyWithPreload(() => import("./Pages/BlogPage"));
const PrivacyPage = lazyWithPreload(() => import("./Pages/PrivacyPage"));
const TermsPage = lazyWithPreload(() => import("./Pages/TermsPage"));
const GuestGuidePage = lazyWithPreload(() => import("./Pages/GuestGuidePage"));
const ReviewsPage = lazyWithPreload(() => import("./Pages/ReviewsPage"));
const WriteReviewPage = lazyWithPreload(() => import("./Pages/WriteReviewPage"));

import ScrollToTop from "./Components/HelperComponents/ScrollToTop";
import Layout from "./Components/HelperComponents/Layout";
import ActionButtons from "./Components/HelperComponents/ActionButtons";
import MetaPixel from "./Components/Analytics/MetaPixel";
import { initWebVitals } from "./Components/Analytics/webVitals";
import CanonicalManager from "./Components/HelperComponents/CanonicalManager";
// Lazy-load non-critical components to isolate bundles
const CookieConsent = lazy(() => import("./Components/HelperComponents/CookieConsent"));
const NotFoundPage = lazyWithPreload(() => import("./Pages/NotFoundPage"));
const CMSAdminPage = lazyWithPreload(() => import("./Pages/CMSAdminPage"));

export function preloadRoute(pathname = "/") {
  const clean = pathname.toLowerCase().replace(/\/+$/, "") || "/";
  if (clean === "/") return HomePage.preload();
  if (clean === "/rooms") return RoomsPage.preload();
  if (clean === "/book-now" || clean.startsWith("/book/")) return BookNowPage.preload();
  if (clean === "/about") return AboutPage.preload();
  if (clean === "/services") return ServicesPage.preload();
  if (clean === "/contact" || clean === "/location") return ContactPage.preload();
  if (clean === "/gallery") return FullGallery.preload();
  if (clean.startsWith("/room/") || clean.startsWith("/rooms/")) return RoomDetails.preload();
  if (clean === "/blog") return BlogPage.preload();
  if (clean === "/privacy" || clean === "/privacy-policy") return PrivacyPage.preload();
  if (clean === "/terms" || clean === "/terms-and-conditions" || clean === "/cancellation-policy") return TermsPage.preload();
  if (clean === "/guest-guide") return GuestGuidePage.preload();
  if (clean === "/reviews") return ReviewsPage.preload();
  if (clean === "/reviews/new" || clean === "/write-review") return WriteReviewPage.preload();
  if (clean.startsWith("/cms") || clean.startsWith("/site-admin")) return CMSAdminPage.preload();
  return NotFoundPage.preload();
}

function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="w-9 h-9 border-3 border-amber-600/20 border-t-amber-600 rounded-full animate-spin" />
        <span className="text-xs uppercase tracking-widest text-gray-500 font-medium">Loading</span>
      </div>
    </div>
  );
}

function ExternalRedirect({ to }) {
  React.useEffect(() => {
    window.location.href = to;
  }, [to]);
  return (
    <div className="min-h-[50vh] flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="w-9 h-9 border-3 border-amber-600/20 border-t-amber-600 rounded-full animate-spin" />
        <span className="text-xs uppercase tracking-widest text-gray-500 font-medium">Redirecting to PMS Staff Portal...</span>
      </div>
    </div>
  );
}

const withSuspense = (Component) => {
  if (Component.isLoaded && Component.isLoaded()) {
    return <Component />;
  }
  return (
    <Suspense fallback={<PageLoader />}>
      <Component />
    </Suspense>
  );
};

function AppContent() {
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => {
    initWebVitals();
    let idleId;
    const timerId = setTimeout(() => {
      if (typeof window !== "undefined" && typeof window.requestIdleCallback === "function") {
        idleId = window.requestIdleCallback(() => setMounted(true), { timeout: 1500 });
      } else {
        setMounted(true);
      }
    }, 4500);
    return () => {
      clearTimeout(timerId);
      if (idleId && typeof window !== "undefined" && window.cancelIdleCallback) {
        window.cancelIdleCallback(idleId);
      }
    };
  }, []);

  const location = useLocation();
  const cleanPath = location.pathname.toLowerCase().replace(/\/+$/, "") || "/";
  const isCmsRoute =
    cleanPath === "/cms" ||
    cleanPath === "/site-admin" ||
    cleanPath.startsWith("/cms/") ||
    cleanPath.startsWith("/site-admin/");

  if (isCmsRoute) {
    return (
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/cms" element={<CMSAdminPage />} />
          <Route path="/cms/*" element={<CMSAdminPage />} />
          <Route path="/site-admin" element={<CMSAdminPage />} />
          <Route path="/site-admin/*" element={<CMSAdminPage />} />
          <Route path="*" element={<CMSAdminPage />} />
        </Routes>
      </Suspense>
    );
  }

  return (
    <>
      <MetaPixel />
      <CanonicalManager />
      <Layout>
        <ScrollToTop />
        <Routes>
          <Route path="/" element={withSuspense(HomePage)} />
          <Route path="/about" element={withSuspense(AboutPage)} />
          <Route path="/services" element={withSuspense(ServicesPage)} />
          <Route path="/rooms" element={withSuspense(RoomsPage)} />
          <Route path="/book-now" element={withSuspense(BookNowPage)} />
          <Route path="/book/:id" element={withSuspense(BookNowPage)} />
          <Route path="/blog" element={withSuspense(BlogPage)} />
          <Route path="/room/:id" element={withSuspense(RoomDetails)} />
          <Route path="/contact" element={withSuspense(ContactPage)} />
          <Route path="/gallery" element={withSuspense(FullGallery)} />
          <Route path="/privacy" element={withSuspense(PrivacyPage)} />
          <Route path="/terms" element={withSuspense(TermsPage)} />
          <Route path="/guest-guide" element={withSuspense(GuestGuidePage)} />
          <Route path="/reviews" element={withSuspense(ReviewsPage)} />
          <Route path="/reviews/new" element={withSuspense(WriteReviewPage)} />
          <Route path="/write-review" element={<Navigate to="/reviews/new" replace />} />

          {/* Client-side fallback redirects for old room & booking URLs → new category slug URLs */}
          <Route path="/room/1" element={<Navigate to="/room/budget-family-room" replace />} />
          <Route path="/room/101" element={<Navigate to="/room/budget-family-room" replace />} />
          <Route path="/book/101" element={<Navigate to="/book/budget-family-room" replace />} />
          <Route path="/book/1" element={<Navigate to="/book/budget-family-room" replace />} />

          <Route path="/room/2" element={<Navigate to="/room/deluxe-room" replace />} />
          <Route path="/room/201" element={<Navigate to="/room/deluxe-room" replace />} />
          <Route path="/book/201" element={<Navigate to="/book/deluxe-room" replace />} />
          <Route path="/book/2" element={<Navigate to="/book/deluxe-room" replace />} />

          <Route path="/room/3" element={<Navigate to="/room/family-room" replace />} />
          <Route path="/room/301" element={<Navigate to="/room/family-room" replace />} />
          <Route path="/book/301" element={<Navigate to="/book/family-room" replace />} />
          <Route path="/book/3" element={<Navigate to="/book/family-room" replace />} />

          <Route path="/rooms/budget-family-room" element={<Navigate to="/room/budget-family-room" replace />} />
          <Route path="/rooms/deluxe-room" element={<Navigate to="/room/deluxe-room" replace />} />
          <Route path="/rooms/family-room" element={<Navigate to="/room/family-room" replace />} />
          {/* Redirect /location → /contact (location info is in contact page) */}
          <Route path="/location" element={<Navigate to="/contact" replace />} />
          {/* Redirect /privacy-policy and /terms-and-conditions aliases */}
          <Route path="/privacy-policy" element={<Navigate to="/privacy" replace />} />
          <Route path="/terms-and-conditions" element={<Navigate to="/terms" replace />} />
          <Route path="/cancellation-policy" element={<Navigate to="/terms" replace />} />

          <Route path="/admin" element={<ExternalRedirect to="https://hotelsherpasoulpms-sigma.vercel.app" />} />
          <Route path="/dashboard" element={<ExternalRedirect to="https://hotelsherpasoulpms-sigma.vercel.app" />} />
          <Route path="/pms" element={<ExternalRedirect to="https://hotelsherpasoulpms-sigma.vercel.app" />} />
          <Route path="/staff" element={<ExternalRedirect to="https://hotelsherpasoulpms-sigma.vercel.app" />} />
          <Route path="*" element={withSuspense(NotFoundPage)} />
        </Routes>
      </Layout>
      <ActionButtons />
      {mounted && (
        <Suspense fallback={null}>
          <CookieConsent />
        </Suspense>
      )}
    </>
  );
}

function App() {
  return (
    <CMSProvider>
      <AppContent />
    </CMSProvider>
  );
}

export default App;
