import React, { useState, useEffect, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Star,
  ShieldCheck,
  Sparkles,
  Check,
  CheckCircle2,
  Mic,
  MicOff,
  AlertCircle,
  ArrowRight,
  RotateCcw,
  Globe,
  Lock,
  ChevronRight,
  Eye,
} from "lucide-react";
import api from "../Components/Utils/api";
import { trackReviewSubmit } from "../Components/Analytics/pixelEvents";

const QUICK_TAGS = [
  "Clean & Spotless",
  "Friendly Staff",
  "Quiet & Peaceful",
  "Fast Wi-Fi",
  "Hot Shower 24/7",
  "Great Thamel Location",
  "Shared Kitchen Access",
  "Good Value",
  "Comfortable Bed",
  "Helpful Front Desk",
  "Luggage Storage",
  "Mountain / City View",
];

export default function WriteReviewPage() {
  const [searchParams] = useSearchParams();

  // Booking verification state
  const [bookingRef, setBookingRef] = useState(searchParams.get("booking") || "");
  const [contactInfo, setContactInfo] = useState(searchParams.get("contact") || "");
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState("");
  const [verifiedStay, setVerifiedStay] = useState(null);

  // Review flow state
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [selectedTags, setSelectedTags] = useState(["Clean & Spotless", "Quiet & Peaceful"]);
  const [rawText, setRawText] = useState("");
  const [isListening, setIsListening] = useState(false);

  // AI Polish state
  const [isPolishing, setIsPolishing] = useState(false);
  const [polishResult, setPolishResult] = useState(null);
  const [polishError, setPolishError] = useState("");
  const [usePolished, setUsePolished] = useState(true);

  // Submission & Bot Protection state
  const formLoadedAtRef = useRef(Date.now());
  const turnstileContainerRef = useRef(null);
  const turnstileSiteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY || "";
  const recaptchaSiteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY || "";
  const [honeypot, setHoneypot] = useState("");
  const [captchaToken, setCaptchaToken] = useState("");
  const [consentConfirmed, setConsentConfirmed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitSuccess, setSubmitSuccess] = useState(null);

  // Load Cloudflare Turnstile or Google reCAPTCHA v3 on review page when site key is configured
  useEffect(() => {
    if (turnstileSiteKey) {
      const renderWidget = () => {
        if (window.turnstile && turnstileContainerRef.current) {
          turnstileContainerRef.current.innerHTML = "";
          window.turnstile.render(turnstileContainerRef.current, {
            sitekey: turnstileSiteKey,
            callback: (token) => setCaptchaToken(token),
            "expired-callback": () => setCaptchaToken(""),
          });
        }
      };
      if (window.turnstile) {
        renderWidget();
      } else if (!document.getElementById("cf-turnstile-script")) {
        const script = document.createElement("script");
        script.id = "cf-turnstile-script";
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        script.onload = renderWidget;
        document.head.appendChild(script);
      }
      return;
    }

    if (recaptchaSiteKey && !document.getElementById("recaptcha-v3-script")) {
      const script = document.createElement("script");
      script.id = "recaptcha-v3-script";
      script.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(recaptchaSiteKey)}`;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
  }, [turnstileSiteKey, recaptchaSiteKey, verifiedStay]);

  // Auto-verify if params provided in URL
  useEffect(() => {
    const bookingParam = searchParams.get("booking");
    if (bookingParam && !verifiedStay) {
      handleVerify(bookingParam, searchParams.get("contact") || "");
    }
  }, [searchParams]);

  const handleVerify = async (refVal, contactVal) => {
    const cleanRef = (refVal || bookingRef).trim();
    if (!cleanRef) {
      setVerifyError("Please enter your Booking ID or Reservation Reference number.");
      return;
    }
    setIsVerifying(true);
    setVerifyError("");

    try {
      const res = await api.post("/reviews-verify", {
        bookingReference: cleanRef,
        emailOrPhone: contactVal || contactInfo,
        honeypot,
        website_hp: honeypot,
      });

      if (res.data?.verified) {
        setVerifiedStay(res.data);
      } else {
        setVerifyError(res.data?.error || "Unable to verify booking. Please check your reservation number.");
      }
    } catch (err) {
      setVerifyError(err.response?.data?.error || "Booking not found in hotel records. Please check your confirmation number.");
    } finally {
      setIsVerifying(false);
    }
  };

  const toggleTag = (tag) => {
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter((t) => t !== tag));
    } else {
      setSelectedTags([...selectedTags, tag]);
    }
  };

  // Voice note via Web Speech API if supported
  const toggleSpeech = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Speech recognition is not supported in this browser. Please type your review.");
      return;
    }

    if (isListening) {
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);
      recognition.onerror = () => setIsListening(false);
      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setRawText((prev) => (prev ? `${prev} ${transcript}` : transcript));
      };
      recognition.start();
    } catch (err) {
      setIsListening(false);
    }
  };

  // AI Polish
  const handlePolish = async () => {
    if (!rawText.trim() && selectedTags.length === 0) {
      setPolishError("Please write a few words or select at least one tag before polishing.");
      return;
    }

    setIsPolishing(true);
    setPolishError("");

    try {
      const res = await api.post("/reviews-polish", {
        text: rawText,
        tags: selectedTags,
        rating,
      });

      if (res.data) {
        setPolishResult(res.data);
        setUsePolished(true);
      }
    } catch (err) {
      setPolishError("AI polishing temporarily unavailable. Your original text will be used.");
    } finally {
      setIsPolishing(false);
    }
  };

  // Final text to submit
  const computedFinalText = () => {
    if (polishResult && usePolished) {
      return polishResult.polished_text;
    }
    if (rawText.trim()) {
      return rawText.trim();
    }
    if (selectedTags.length > 0) {
      return `Highlights: ${selectedTags.join(", ")}.`;
    }
    return "Great stay at Hotel Sherpa Soul.";
  };

  // Submission handler
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!verifiedStay) {
      setSubmitError("Please verify your booking before submitting your review.");
      return;
    }
    if (!consentConfirmed) {
      setSubmitError("Please check the box confirming this is your genuine stay experience.");
      return;
    }

    if (honeypot) {
      return;
    }

    if (turnstileSiteKey && !captchaToken) {
      setSubmitError("Please complete the human verification challenge before submitting.");
      return;
    }

    setIsSubmitting(true);
    setSubmitError("");

    try {
      let resolvedCaptchaToken = captchaToken || null;
      if (!resolvedCaptchaToken && recaptchaSiteKey && typeof window !== "undefined" && window.grecaptcha) {
        resolvedCaptchaToken = await new Promise((resolve) => {
          window.grecaptcha.ready(() => {
            window.grecaptcha
              .execute(recaptchaSiteKey, { action: "review_submit" })
              .then(resolve)
              .catch(() => resolve(null));
          });
        });
      }

      const payload = {
        reservationId: verifiedStay.reservationId,
        rating,
        tags: selectedTags,
        originalText: rawText,
        finalText: computedFinalText(),
        originalLanguage: polishResult?.detected_language || "en",
        polishedText: polishResult?.polished_text || null,
        englishTranslation: polishResult?.english_translation || null,
        aiPolished: Boolean(polishResult && usePolished),
        aiAuditTrail: polishResult?.changes_made ? { changes: polishResult.changes_made, engine: polishResult.engine } : null,
        consentConfirmed: true,
        honeypot,
        website_hp: honeypot,
        formRenderedAt: formLoadedAtRef.current,
        captchaToken: resolvedCaptchaToken,
      };

      const res = await api.post("/reviews-submit", payload);

      if (res.data?.success && !res.data?.botFiltered) {
        setSubmitSuccess(res.data);
        trackReviewSubmit({
          review_id: res.data.reviewId,
          rating,
          room_type: verifiedStay?.roomType,
          stay_month: verifiedStay?.stayMonth,
          tags: selectedTags,
          has_text: Boolean(rawText?.trim()),
          ai_polished: Boolean(polishResult && usePolished),
          source_page: "/reviews/new",
        });
      } else {
        setSubmitError(res.data?.error || "Submission could not be completed.");
      }
    } catch (err) {
      setSubmitError(err.response?.data?.error || "Failed to submit review. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        {/* Navigation Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs text-slate-500">
          <Link to="/" className="hover:text-amber-700 transition">
            Home
          </Link>
          <ChevronRight className="w-3 h-3 text-slate-400" />
          <Link to="/reviews" className="hover:text-amber-700 transition">
            Guest Reviews
          </Link>
          <ChevronRight className="w-3 h-3 text-slate-400" />
          <span className="text-slate-800 font-medium">Leave a Review</span>
        </nav>

        {/* Page Header */}
        <header className="mb-8">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 mb-3 border border-emerald-200">
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            Verified Stay Review System
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Share Your Experience at Hotel Sherpa Soul
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed">
            Your authentic feedback helps future travelers discover our quiet oasis in Thamel. 
            Reviews are verified against confirmed reservations to prevent spam and fake reviews.
          </p>
        </header>

        {/* Success Screen */}
        {submitSuccess ? (
          <div className="bg-white rounded-2xl p-8 border border-emerald-200 shadow-sm text-center">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Thank You, {submitSuccess.displayName}!</h2>
            <p className="text-slate-600 mb-6 max-w-lg mx-auto text-sm sm:text-base">
              Your verified review has been submitted to the front-desk team. Following our genuine stay review moderation, 
              it will be published on our public Reviews page.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link
                to="/reviews"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-sm transition shadow-sm"
              >
                View Public Reviews <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/"
                className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm transition"
              >
                Back to Homepage
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Hidden Honeypot Trap against automated bot spam */}
            <div
              style={{ position: "absolute", left: "-9999px", width: "1px", height: "1px", overflow: "hidden" }}
              aria-hidden="true"
            >
              <label htmlFor="review-website-hp">Leave this field empty</label>
              <input
                id="review-website-hp"
                name="website_hp"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>
            {/* Step 1: Verified Stay Lookup */}
            <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center">
                    1
                  </span>
                  <h2 className="text-base font-bold text-slate-900">Verify Your Stay</h2>
                </div>
                {verifiedStay && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                    <Check className="w-3.5 h-3.5" /> Verified
                  </span>
                )}
              </div>

              {!verifiedStay ? (
                <div className="space-y-4">
                  <p className="text-xs text-slate-500">
                    To maintain 100% genuine reviews without bot spam, please enter your Booking Reference (from your confirmation email) or Reservation ID.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="bookingRefInput" className="block text-xs font-semibold text-slate-700 mb-1">
                        Booking ID or Reference Number *
                      </label>
                      <input
                        id="bookingRefInput"
                        type="text"
                        value={bookingRef}
                        onChange={(e) => setBookingRef(e.target.value)}
                        placeholder="e.g. HSS-1042 or Reservation ID"
                        className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                        required
                      />
                    </div>
                    <div>
                      <label htmlFor="contactInfoInput" className="block text-xs font-semibold text-slate-700 mb-1">
                        Guest Email or Phone (Optional)
                      </label>
                      <input
                        id="contactInfoInput"
                        type="text"
                        value={contactInfo}
                        onChange={(e) => setContactInfo(e.target.value)}
                        placeholder="e.g. your email or phone"
                        className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                      />
                    </div>
                  </div>

                  {verifyError && (
                    <div className="flex items-center gap-2 text-xs text-rose-700 bg-rose-50 p-3 rounded-lg border border-rose-200">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{verifyError}</span>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => handleVerify()}
                    disabled={isVerifying || !bookingRef.trim()}
                    className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs transition disabled:opacity-50"
                  >
                    {isVerifying ? "Verifying..." : "Verify Booking"}
                  </button>
                </div>
              ) : (
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs sm:text-sm">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-slate-900 flex items-center gap-2">
                        <span>{verifiedStay.roomType}</span>
                        <span className="text-slate-400 font-normal">•</span>
                        <span className="text-slate-600 font-normal">{verifiedStay.stayMonth || "Verified Guest"}</span>
                      </div>
                      <div className="text-slate-500 text-xs mt-0.5">
                        Guest: <span className="font-semibold text-slate-700">{verifiedStay.displayName}</span> {verifiedStay.country ? `(${verifiedStay.country})` : ""}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setVerifiedStay(null)}
                      className="text-xs text-slate-500 hover:text-slate-800 underline self-start sm:self-center"
                    >
                      Change booking
                    </button>
                  </div>
                </div>
              )}
            </section>

            {/* Step 2: Rating & Quick Tags (One-Tap Experience) */}
            <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <span className="w-6 h-6 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center">
                  2
                </span>
                <h2 className="text-base font-bold text-slate-900">Your Rating & Highlights</h2>
              </div>

              {/* Star Rating */}
              <div className="mb-6">
                <label className="block text-xs font-semibold text-slate-700 mb-2">Overall Rating *</label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const active = (hoverRating || rating) >= star;
                    return (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        aria-label={`Rate ${star} out of 5 stars`}
                        className="p-1 focus:outline-none focus:ring-2 focus:ring-amber-500 rounded"
                      >
                        <Star
                          className={`w-8 h-8 transition ${
                            active ? "text-amber-400 fill-amber-400" : "text-slate-300"
                          }`}
                        />
                      </button>
                    );
                  })}
                  <span className="text-sm font-bold text-slate-700 ml-2">
                    {rating === 5 ? "Exceptional (5/5)" : rating === 4 ? "Very Good (4/5)" : rating === 3 ? "Good (3/5)" : rating === 2 ? "Fair (2/5)" : "Needs Improvement (1/5)"}
                  </span>
                </div>
              </div>

              {/* Quick Tags Grid */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  What did you like most? (Tap any that apply — zero typing required)
                </label>
                <div className="flex flex-wrap gap-2">
                  {QUICK_TAGS.map((tag) => {
                    const isSelected = selectedTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleTag(tag)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium transition border ${
                          isSelected
                            ? "bg-amber-100 text-amber-900 border-amber-300 font-semibold"
                            : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {isSelected ? "✓ " : "+ "}
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Step 3: Optional Text & AI Polish */}
            <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center">
                    3
                  </span>
                  <h2 className="text-base font-bold text-slate-900">Your Own Words (Optional)</h2>
                </div>
                <button
                  type="button"
                  onClick={toggleSpeech}
                  title="Speak your review"
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition border ${
                    isListening
                      ? "bg-rose-100 text-rose-800 border-rose-300 animate-pulse"
                      : "bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200"
                  }`}
                >
                  {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                  {isListening ? "Listening..." : "Voice Dictate"}
                </button>
              </div>

              <p className="text-xs text-slate-500 mb-2">
                Write in any language (English, Nepali, Chinese, Spanish, Hindi, etc.). You can use our AI Polish button 
                to cleanly format grammar without changing your sentiments or adding claims.
              </p>

              <textarea
                rows={3}
                value={rawText}
                onChange={(e) => {
                  setRawText(e.target.value);
                  if (polishResult) setPolishResult(null);
                }}
                placeholder="e.g. Quiet location, friendly family hosts, hot water was great after our trek."
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-amber-500 focus:border-amber-500 mb-3"
              />

              {/* AI Polish Button */}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handlePolish}
                  disabled={isPolishing || (!rawText.trim() && selectedTags.length === 0)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white text-xs font-semibold transition shadow-sm disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-200" />
                  {isPolishing ? "Polishing Grammar..." : "Polish My Review (AI Assist)"}
                </button>
                <span className="text-[11px] text-slate-400">
                  Strictly fixes grammar & clarity. Never invents experiences.
                </span>
              </div>

              {polishError && (
                <div className="mt-3 text-xs text-amber-700 bg-amber-50 p-2.5 rounded-lg border border-amber-200">
                  {polishError}
                </div>
              )}

              {/* Side-by-Side / Diff Comparison when polished */}
              {polishResult && (
                <div className="mt-4 p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-800 border-b border-slate-200 pb-2">
                    <span className="flex items-center gap-1 text-amber-700">
                      <Sparkles className="w-3.5 h-3.5" /> AI Polish Comparison
                    </span>
                    <span className="text-[11px] font-normal text-slate-500">
                      Language: {polishResult.detected_language}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 bg-white rounded-lg border border-slate-200">
                      <div className="font-semibold text-slate-500 mb-1">Your Original:</div>
                      <p className="text-slate-700 italic">
                        {rawText || `[Tags only: ${selectedTags.join(", ")}]`}
                      </p>
                    </div>
                    <div className="p-3 bg-white rounded-lg border border-amber-300 shadow-sm">
                      <div className="font-semibold text-amber-800 mb-1 flex items-center justify-between">
                        <span>Polished Version:</span>
                        <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-1.5 py-0.5 rounded">
                          Cleaned
                        </span>
                      </div>
                      <p className="text-slate-900 font-medium">{polishResult.polished_text}</p>
                      {polishResult.english_translation && (
                        <div className="mt-2 pt-2 border-t border-slate-100 text-slate-600">
                          <span className="font-semibold text-slate-700">English Translation: </span>
                          {polishResult.english_translation}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-500 italic">
                    Note: {polishResult.changes_made}
                  </div>

                  {/* Toggle choice */}
                  <div className="flex items-center gap-4 text-xs font-medium pt-1">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio"
                        name="usePolishedToggle"
                        checked={usePolished}
                        onChange={() => setUsePolished(true)}
                        className="text-amber-600 focus:ring-amber-500"
                      />
                      <span>Use Polished Version</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio"
                        name="usePolishedToggle"
                        checked={!usePolished}
                        onChange={() => setUsePolished(false)}
                        className="text-amber-600 focus:ring-amber-500"
                      />
                      <span>Keep My Exact Words</span>
                    </label>
                  </div>
                </div>
              )}
            </section>

            {/* Step 4: Final Preview & Compliance Consent */}
            <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <span className="w-6 h-6 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center">
                  4
                </span>
                <h2 className="text-base font-bold text-slate-900">Preview & Confirm</h2>
              </div>

              {/* Published Review Preview Card */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 mb-4">
                <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1">
                  <Eye className="w-3.5 h-3.5" /> Published Card Preview
                </div>
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-4 h-4 ${s <= rating ? "text-amber-400 fill-amber-400" : "text-slate-200"}`}
                        />
                      ))}
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      <ShieldCheck className="w-3 h-3 text-emerald-600" /> Verified Stay
                    </span>
                  </div>

                  <p className="text-sm text-slate-800 leading-relaxed font-normal">
                    "{computedFinalText()}"
                  </p>

                  {selectedTags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {selectedTags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <div>
                      <span className="font-semibold text-slate-700">
                        {verifiedStay ? verifiedStay.displayName : "Verified Guest"}
                      </span>
                      {verifiedStay?.country && <span> • {verifiedStay.country}</span>}
                    </div>
                    <span>{verifiedStay?.stayMonth || "Recent Stay"}</span>
                  </div>
                </div>
              </div>

              {/* Compliance & Anti-Incentive Consent */}
              <div className="space-y-3 pt-2">
                <label className="flex items-start gap-2.5 cursor-pointer text-xs text-slate-700 leading-normal">
                  <input
                    type="checkbox"
                    checked={consentConfirmed}
                    onChange={(e) => setConsentConfirmed(e.target.checked)}
                    required
                    className="mt-0.5 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                  />
                  <span>
                    I confirm this review represents my own genuine stay experience at Hotel Sherpa Soul. 
                    I have not been offered any discount, compensation, free stay, or incentive in exchange for this review.
                  </span>
                </label>

                <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <Lock className="w-3 h-3 text-slate-400" />
                  <span>
                    Your full name and contact details are kept private. Your review will be published under your anonymized name.
                  </span>
                </div>
              </div>

              {turnstileSiteKey && (
                <div className="mt-4">
                  <div ref={turnstileContainerRef} className="min-h-[65px]" />
                </div>
              )}

              {submitError && (
                <div className="mt-4 flex items-center gap-2 text-xs text-rose-700 bg-rose-50 p-3 rounded-lg border border-rose-200">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              <div className="mt-6">
                <button
                  type="submit"
                  disabled={isSubmitting || !consentConfirmed || !verifiedStay}
                  className="w-full py-3.5 px-6 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm transition shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isSubmitting ? "Submitting for Moderation..." : "Submit Verified Review"}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </section>
          </form>
        )}
      </div>
    </main>
  );
}

