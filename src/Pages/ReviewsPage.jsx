import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Star,
  ShieldCheck,
  CheckCircle2,
  Filter,
  MessageSquare,
  ArrowRight,
  Globe,
  Bed,
  Calendar,
  Sparkles,
  HeartHandshake,
  Check,
  ChevronRight,
} from "lucide-react";
import api from "../Components/Utils/api";
import { trackBookingClick, trackWhatsAppClick } from "../Components/Analytics/pixelEvents";

const ROOM_FILTERS = [
  { id: "all", label: "All Rooms" },
  { id: "deluxe", label: "Deluxe Room", link: "/room/deluxe-room" },
  { id: "budget", label: "Budget Family Room", link: "/room/budget-family-room" },
  { id: "family", label: "Family Room", link: "/room/family-room" },
];

const POPULAR_TAGS = [
  "All Highlights",
  "Clean & Spotless",
  "Quiet & Peaceful",
  "Friendly Staff",
  "Fast Wi-Fi",
  "Hot Shower 24/7",
  "Shared Kitchen Access",
  "Great Thamel Location",
  "Good Value",
];

export default function ReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState({
    averageRating: null,
    totalReviews: null,
    directCount: 0,
    googleCount: 0,
    googleMapsUri: "https://www.google.com/maps?cid=9165690628119251158",
  });
  const [selectedRating, setSelectedRating] = useState("all");
  const [selectedRoom, setSelectedRoom] = useState("all");
  const [selectedTag, setSelectedTag] = useState("All Highlights");
  const [expandedOriginals, setExpandedOriginals] = useState({});
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    async function loadReviews() {
      setIsLoading(true);
      try {
        const res = await api.get("/reviews");
        if (res.data) {
          setReviews(res.data.reviews || []);
          setStats({
            averageRating: res.data.averageRating ? Number(res.data.averageRating).toFixed(1) : null,
            totalReviews: res.data.userRatingCount || (res.data.reviews || []).length || 0,
            directCount: res.data.directReviewsCount || 0,
            googleCount: res.data.googleReviewsCount || 0,
            googleMapsUri: res.data.googleMapsUri || "https://www.google.com/maps?cid=9165690628119251158",
          });
        }
      } catch (err) {
        console.warn("Failed to fetch dynamic reviews, using pre-rendered list:", err.message);
      } finally {
        setIsLoading(false);
      }
    }
    loadReviews();
  }, []);

  const toggleOriginal = (reviewId) => {
    setExpandedOriginals((prev) => ({
      ...prev,
      [reviewId]: !prev[reviewId],
    }));
  };

  // Filter reviews
  const filteredReviews = reviews.filter((r) => {
    // Rating filter
    if (selectedRating !== "all" && Number(r.rating) !== Number(selectedRating)) {
      return false;
    }
    // Room filter
    if (selectedRoom !== "all") {
      const roomStr = (r.roomType || "").toLowerCase();
      if (selectedRoom === "deluxe" && !roomStr.includes("deluxe")) return false;
      if (selectedRoom === "budget" && !roomStr.includes("budget")) return false;
      if (selectedRoom === "family" && !roomStr.includes("family")) return false;
    }
    // Tag filter
    if (selectedTag !== "All Highlights") {
      const tags = Array.isArray(r.tags) ? r.tags : [];
      if (!tags.some((t) => t.toLowerCase() === selectedTag.toLowerCase())) {
        return false;
      }
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      {/* Hero Header */}
      <header className="bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 text-white pt-24 pb-16 px-4 sm:px-6 lg:px-8 border-b border-slate-800">
        <div className="max-w-6xl mx-auto">
          {/* Breadcrumbs */}
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-400 mb-6">
            <Link to="/" className="hover:text-amber-400 transition">
              Home
            </Link>
            <ChevronRight className="w-3 h-3 text-slate-500" />
            <span className="text-slate-200 font-medium">Guest Reviews</span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 mb-4">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                100% Verified Guest Stays
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight leading-tight">
                Real Guest Reviews of Hotel Sherpa Soul
              </h1>

              <p className="mt-4 text-sm sm:text-base text-slate-300 leading-relaxed">
                Discover honest, un-incentivized feedback from travelers who have stayed in our quiet alleyway sanctuary in Thamel, Kathmandu.
                We never offer discounts, free stays, or incentives for reviews.
              </p>

              {/* Compliance & Anti-Incentive Notice */}
              <div className="mt-4 inline-flex items-center gap-2 text-xs text-slate-400 bg-slate-800/60 px-3.5 py-2 rounded-xl border border-slate-700/60">
                <HeartHandshake className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Strict Anti-Incentive Guarantee: All direct reviews are linked to verified PMS reservations.</span>
              </div>
            </div>

            {/* Overall Rating Card */}
            <div className="bg-slate-800/80 backdrop-blur-md p-6 rounded-3xl border border-slate-700/80 shadow-2xl flex flex-col items-center text-center sm:min-w-[280px]">
              {stats.averageRating ? (
                <div className="text-5xl font-black text-amber-400 tracking-tight flex items-baseline gap-1">
                  {stats.averageRating}
                  <span className="text-lg text-slate-400 font-normal">/ 5.0</span>
                </div>
              ) : (
                <div className="text-3xl font-extrabold text-amber-400 tracking-tight py-2">
                  Verified Reviews
                </div>
              )}

              <div className="flex items-center gap-1 my-2">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star key={s} className="w-5 h-5 text-amber-400 fill-amber-400" />
                ))}
              </div>

              <div className="text-xs text-slate-300 font-medium mt-1">
                Based on verified direct stays & Google reviews
              </div>

              <div className="mt-5 w-full pt-4 border-t border-slate-700/80 flex flex-col gap-2">
                <Link
                  to="/reviews/new"
                  className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white font-bold text-xs transition shadow-md flex items-center justify-center gap-1.5"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  Leave a Verified Review
                </Link>
                <Link
                  to="/book-now"
                  onClick={() =>
                    trackBookingClick("reviews_header", {
                      source_page: "/reviews",
                      cta_text: "Book Direct & Save 10%",
                    })
                  }
                  className="w-full py-2 px-4 rounded-xl bg-slate-700/60 hover:bg-slate-700 text-slate-200 font-semibold text-xs transition flex items-center justify-center gap-1"
                >
                  Book Direct & Save 10%
                </Link>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content & Filter Area */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Filter Controls Bar */}
        <section aria-label="Review Filters" className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm mb-8 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
              <Filter className="w-4 h-4 text-amber-600" />
              Filter Reviews
            </div>
            <div className="text-xs text-slate-500 font-medium">
              Showing <span className="font-bold text-slate-900">{filteredReviews.length}</span> verified reviews
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Star Rating Select */}
            <div>
              <label htmlFor="ratingFilter" className="block text-xs font-semibold text-slate-700 mb-1">
                Star Rating
              </label>
              <select
                id="ratingFilter"
                value={selectedRating}
                onChange={(e) => setSelectedRating(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-slate-50 focus:ring-2 focus:ring-amber-500 font-medium"
              >
                <option value="all">All Ratings (1 - 5 Stars)</option>
                <option value="5">5 Stars (Exceptional)</option>
                <option value="4">4 Stars (Very Good)</option>
                <option value="3">3 Stars (Good)</option>
              </select>
            </div>

            {/* Room Type Select */}
            <div>
              <label htmlFor="roomFilter" className="block text-xs font-semibold text-slate-700 mb-1">
                Room Type
              </label>
              <select
                id="roomFilter"
                value={selectedRoom}
                onChange={(e) => setSelectedRoom(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-slate-50 focus:ring-2 focus:ring-amber-500 font-medium"
              >
                {ROOM_FILTERS.map((rf) => (
                  <option key={rf.id} value={rf.id}>
                    {rf.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Highlight Tag Select */}
            <div>
              <label htmlFor="tagFilter" className="block text-xs font-semibold text-slate-700 mb-1">
                Stay Highlight
              </label>
              <select
                id="tagFilter"
                value={selectedTag}
                onChange={(e) => setSelectedTag(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-slate-50 focus:ring-2 focus:ring-amber-500 font-medium"
              >
                {POPULAR_TAGS.map((tag) => (
                  <option key={tag} value={tag}>
                    {tag}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* Reviews Grid */}
        <section aria-label="Customer Reviews List" className="space-y-4">
          {filteredReviews.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
              <MessageSquare className="w-12 h-12 text-slate-400 mx-auto mb-3" />
              <h2 className="text-base font-bold text-slate-800">No reviews found matching your filter criteria.</h2>
              <p className="text-xs text-slate-500 mt-1">
                Try selecting "All Ratings" or "All Rooms" to view all guest feedback.
              </p>
              <button
                onClick={() => {
                  setSelectedRating("all");
                  setSelectedRoom("all");
                  setSelectedTag("All Highlights");
                }}
                className="mt-4 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredReviews.map((r, idx) => {
                const isExpanded = Boolean(expandedOriginals[r.id || idx]);
                const hasTranslation = Boolean(r.originalText && r.originalLanguage && r.originalLanguage !== "en");

                return (
                  <article
                    key={r.id || `review-${idx}`}
                    className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between hover:shadow-md transition"
                  >
                    <div>
                      {/* Top Row: Stars + Verified Badge */}
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-1" aria-label={`${r.rating} out of 5 stars`}>
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-4 h-4 ${
                                s <= Number(r.rating) ? "text-amber-400 fill-amber-400" : "text-slate-200"
                              }`}
                            />
                          ))}
                        </div>

                        {r.isLiveGoogleReview === true || r.source === "google_places_api" ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
                            Google review
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                            {r.isVerifiedStay ? "Verified Stay" : "Guest review"}
                          </span>
                        )}
                      </div>

                      {/* Review Text */}
                      {Boolean(r.text && String(r.text).trim()) && (
                        <p className="text-sm text-slate-800 leading-relaxed font-normal mb-3">
                          "{r.text}"
                        </p>
                      )}

                      {/* Multilingual Original Toggle */}
                      {hasTranslation && (
                        <div className="mb-3 pt-2 border-t border-slate-100 text-xs">
                          <button
                            type="button"
                            onClick={() => toggleOriginal(r.id || idx)}
                            className="text-amber-700 hover:text-amber-800 font-semibold flex items-center gap-1 transition"
                          >
                            <Globe className="w-3.5 h-3.5" />
                            {isExpanded ? "Hide original text" : `View original review (${r.originalLanguage})`}
                          </button>
                          {isExpanded && (
                            <div className="mt-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 italic">
                              "{r.originalText}"
                            </div>
                          )}
                        </div>
                      )}

                      {/* Selected Tags */}
                      {Array.isArray(r.tags) && r.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mb-3">
                          {r.tags.map((tag) => (
                            <span
                              key={tag}
                              className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Footer Row: Guest Name & Stay Context */}
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                      <div className="flex items-center gap-2">
                        {(r.authorAttribution?.photoUri || r.authorPhoto) && (
                          <img
                            src={r.authorAttribution?.photoUri || r.authorPhoto}
                            alt={r.authorAttribution?.displayName || r.authorName || "Reviewer"}
                            referrerPolicy="no-referrer"
                            width="24"
                            height="24"
                            loading="lazy"
                            className="w-6 h-6 rounded-full object-cover"
                          />
                        )}
                        <div>
                          {(r.authorAttribution?.uri || r.authorUri) ? (
                            <a
                              href={r.authorAttribution?.uri || r.authorUri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-semibold text-slate-800 hover:text-amber-700 hover:underline"
                            >
                              {r.authorAttribution?.displayName || r.authorName}
                            </a>
                          ) : (
                            <span className="font-semibold text-slate-800">
                              {r.authorAttribution?.displayName || r.authorName || "Guest"}
                            </span>
                          )}
                          {r.country && <span> • {r.country}</span>}
                          {r.roomType && (
                            <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1">
                              <Bed className="w-3 h-3 text-slate-400" />
                              <span>{r.roomType}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="text-right text-[11px] text-slate-400">
                        {r.stayMonth || r.relativePublishTimeDescription || r.relativeTime || ""}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {filteredReviews.some((r) => r.isLiveGoogleReview === true || r.source === "google_places_api") && (
            <div className="mt-4 flex justify-end">
              <a
                href={stats.googleMapsUri}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-slate-500 hover:text-slate-700 underline underline-offset-2"
              >
                Powered by Google Maps
              </a>
            </div>
          )}
        </section>

        {/* SEO Internal Links & Room Navigation Section */}
        <section aria-label="Explore Our Rooms" className="mt-16 pt-12 border-t border-slate-200">
          <div className="text-center max-w-xl mx-auto mb-8">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Experience Hotel Sherpa Soul in Thamel
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Quiet rooms, solar-backed hot water, high-speed Wi-Fi, and a free shared kitchen for travelers.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-base">Deluxe Double Room</h3>
                <p className="text-xs text-slate-600 mt-1">
                  King-size bed, private balcony, modern bathroom with 24/7 hot shower, and work desk.
                </p>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="text-lg font-bold text-amber-700">$18 / night</span>
                  <span className="text-xs text-slate-500 line-through">$20 regular</span>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                <Link to="/room/deluxe-room" className="text-xs font-semibold text-slate-700 hover:text-amber-700">
                  Room Details →
                </Link>
                <Link
                  to="/book/deluxe-room"
                  onClick={() =>
                    trackBookingClick("reviews_room_card_deluxe", {
                      room_type: "Deluxe Double Room",
                      price: 18,
                      source_page: "/reviews",
                      cta_text: "Book Deluxe",
                    })
                  }
                  className="px-3 py-1.5 rounded-lg bg-[#c2410c] hover:bg-[#9a3412] text-white text-xs font-semibold"
                >
                  Book Deluxe
                </Link>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-base">Budget Family Room</h3>
                <p className="text-xs text-slate-600 mt-1">
                  Double bed plus single bed, quiet setting, sound-insulated windows, and high-speed Wi-Fi.
                </p>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="text-lg font-bold text-amber-700">$18 / night</span>
                  <span className="text-xs text-slate-500 line-through">$20 regular</span>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                <Link to="/room/budget-family-room" className="text-xs font-semibold text-slate-700 hover:text-amber-700">
                  Room Details →
                </Link>
                <Link
                  to="/book/budget-family-room"
                  onClick={() =>
                    trackBookingClick("reviews_room_card_budget", {
                      room_type: "Budget Family Room",
                      price: 18,
                      source_page: "/reviews",
                      cta_text: "Book Budget",
                    })
                  }
                  className="px-3 py-1.5 rounded-lg bg-[#c2410c] hover:bg-[#9a3412] text-white text-xs font-semibold"
                >
                  Book Budget
                </Link>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-base">Family Suite Room</h3>
                <p className="text-xs text-slate-600 mt-1">
                  Spacious suite accommodating up to 4 guests with seating area and panoramic city views.
                </p>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="text-lg font-bold text-amber-700">$27 / night</span>
                  <span className="text-xs text-slate-500 line-through">$30 regular</span>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                <Link to="/room/family-room" className="text-xs font-semibold text-slate-700 hover:text-amber-700">
                  Room Details →
                </Link>
                <Link
                  to="/book/family-room"
                  onClick={() =>
                    trackBookingClick("reviews_room_card_family", {
                      room_type: "Family Suite Room",
                      price: 27,
                      source_page: "/reviews",
                      cta_text: "Book Family",
                    })
                  }
                  className="px-3 py-1.5 rounded-lg bg-[#c2410c] hover:bg-[#9a3412] text-white text-xs font-semibold"
                >
                  Book Family
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Direct Booking CTA Banner */}
        <section aria-label="Direct Booking Banner" className="mt-12 bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-3xl p-8 border border-slate-700 shadow-xl flex flex-col sm:flex-row items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 mb-2">
              <Check className="w-3.5 h-3.5" /> 10% Direct Booking Discount Applied
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
              Ready to Book Your Stay in Thamel?
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-lg">
              Book directly through our website to enjoy best rate guarantee, free luggage storage during trekking, and free shared kitchen access.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <Link
              to="/book-now"
              onClick={() =>
                trackBookingClick("reviews_cta_banner", {
                  source_page: "/reviews",
                  cta_text: "Book Direct Now",
                })
              }
              className="px-6 py-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs transition shadow-md text-center flex items-center justify-center min-h-[44px]"
            >
              Book Direct Now
            </Link>
            <a
              href="https://wa.me/9779818259472?text=Hi%20Hotel%20Sherpa%20Soul%2C%20I%20saw%20your%20verified%20guest%20reviews%20and%20would%20like%20to%20inquire%20about%20a%20booking."
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackWhatsAppClick("reviews_cta_banner", {
                  source_page: "/reviews",
                  cta_text: "WhatsApp Us",
                })
              }
              className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition border border-emerald-500 text-center flex items-center justify-center min-h-[44px]"
            >
              WhatsApp Us
            </a>
            <Link
              to="/contact"
              className="px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs transition border border-slate-700 text-center flex items-center justify-center min-h-[44px]"
            >
              Contact Front Desk
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}

