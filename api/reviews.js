import https from "https";
import { sql } from "./_db.js";
import submitHandler from "./reviews-submit.js";

// In-memory cache for serverless environment (5 minutes for live page)
let cache = {
  data: null,
  timestamp: 0,
};
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

const PLACE_ID = process.env.GOOGLE_PLACE_ID || "ChIJE3xLXdEZ6zkR1sgsehATM38";
const GOOGLE_MAPS_URI = "https://maps.app.goo.gl/nDB9DnLtb6taeaLRA";
const FALLBACK_GOOGLE_RATING = 3.7;
const FALLBACK_GOOGLE_COUNT = 3;

async function fetchFromGooglePlaces(apiKey, placeId) {
  return new Promise((resolve, reject) => {
    const url = `https://places.googleapis.com/v1/places/${placeId}`;
    const req = https.get(
      url,
      {
        headers: {
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask": "id,displayName,formattedAddress,rating,userRatingCount,googleMapsUri,reviews",
        },
        timeout: 8000,
      },
      (res) => {
        let raw = "";
        res.on("data", (chunk) => (raw += chunk));
        res.on("end", () => {
          if (res.statusCode < 200 || res.statusCode >= 300) {
            return reject(new Error(`Google Places API returned status ${res.statusCode}: ${raw.substring(0, 200)}`));
          }
          try {
            const parsed = JSON.parse(raw);
            resolve(parsed);
          } catch (e) {
            reject(new Error(`Failed to parse Google response: ${e.message}`));
          }
        });
      }
    );

    req.on("timeout", () => {
      req.destroy();
      reject(new Error("Google Places API request timed out"));
    });

    req.on("error", reject);
  });
}

export default async function handler(req, res) {
  // Allow POST to submit review directly via /api/reviews
  if (req.method === "POST") {
    return submitHandler(req, res);
  }

  // Only allow GET
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  // Set CORS and Cache-Control headers
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600");

  const now = Date.now();

  try {
    // 1. Fetch approved direct reviews from Neon PostgreSQL
    let directReviews = [];
    try {
      const dbRows = await sql`
        SELECT 
          id,
          display_name as "authorName",
          country,
          room_type as "roomType",
          stay_month as "stayMonth",
          rating,
          tags,
          final_text as text,
          original_text as "originalText",
          original_language as "originalLanguage",
          english_translation as "englishTranslation",
          ai_polished as "aiPolished",
          is_verified_stay as "isVerifiedStay",
          created_at as "createdAt"
        FROM reviews
        WHERE status = 'approved'
        ORDER BY created_at DESC
        LIMIT 100
      `;

      directReviews = dbRows.map((r) => ({
        id: r.id,
        authorName: r.authorName,
        country: r.country,
        roomType: r.roomType,
        stayMonth: r.stayMonth,
        rating: r.rating,
        tags: Array.isArray(r.tags) ? r.tags : [],
        text: r.text,
        originalText: r.originalText,
        originalLanguage: r.originalLanguage,
        englishTranslation: r.englishTranslation,
        aiPolished: r.aiPolished,
        isVerifiedStay: Boolean(r.isVerifiedStay),
        source: "direct",
        createdAt: r.createdAt,
      }));
    } catch (dbErr) {
      console.warn("[api/reviews] Database fetch error for direct reviews:", dbErr.message);
    }

    // 2. Fetch Google Places reviews (New Places API v1)
    let googleReviews = [];
    let googleRating = FALLBACK_GOOGLE_RATING;
    let googleCount = FALLBACK_GOOGLE_COUNT;
    let googleMapsUri = GOOGLE_MAPS_URI;
    const apiKey = process.env.GOOGLE_PLACES_API_KEY;

    if (apiKey) {
      try {
        const data = await fetchFromGooglePlaces(apiKey, PLACE_ID);
        if (typeof data.rating === "number") googleRating = data.rating;
        if (typeof data.userRatingCount === "number") googleCount = data.userRatingCount;
        if (data.googleMapsUri) googleMapsUri = data.googleMapsUri;
        if (Array.isArray(data.reviews)) {
          googleReviews = data.reviews.map((r, i) => ({
            id: r.name || `google-review-${i}`,
            authorAttribution: {
              displayName: r.authorAttribution?.displayName || "",
              uri: r.authorAttribution?.uri || null,
              photoUri: r.authorAttribution?.photoUri || null,
            },
            authorName: r.authorAttribution?.displayName || "",
            authorUri: r.authorAttribution?.uri || null,
            authorPhoto: r.authorAttribution?.photoUri || null,
            rating: r.rating ?? null,
            relativePublishTimeDescription: r.relativePublishTimeDescription || "",
            relativeTime: r.relativePublishTimeDescription || "",
            publishTime: r.publishTime || null,
            text: r.text?.text || r.originalText?.text || "",
            isLiveGoogleReview: true,
            source: "google_places_api",
            googleMapsUri: r.googleMapsUri || data.googleMapsUri || GOOGLE_MAPS_URI,
          }));
        }
      } catch (gErr) {
        console.warn("[api/reviews] Google Places API warning:", gErr.message);
      }
    }

    // Combine direct DB reviews first, then live Google Places API reviews (no hardcoded fallback review copy)
    const combined = [...directReviews, ...googleReviews];
    const hasLiveGoogle = googleReviews.length > 0;

    const payload = {
      source: hasLiveGoogle ? "live_google_and_direct" : "fallback_summary",
      name: "Hotel Sherpa Soul",
      formattedAddress: "Thamel Bhagwati Marg, Kathmandu, Nepal",
      averageRating: googleRating,
      rating: googleRating,
      userRatingCount: googleCount,
      directReviewsCount: directReviews.length,
      googleReviewsCount: googleReviews.length,
      googleMapsUri,
      reviews: combined,
      directReviews,
      googleReviews,
      updatedAt: new Date().toISOString(),
    };

    cache = {
      data: payload,
      timestamp: now,
    };

    return res.status(200).json(payload);
  } catch (error) {
    console.error("[api/reviews] Unexpected error:", error.message);
    const fallbackPayload = {
      source: "fallback_safe",
      name: "Hotel Sherpa Soul",
      averageRating: FALLBACK_GOOGLE_RATING,
      rating: FALLBACK_GOOGLE_RATING,
      userRatingCount: FALLBACK_GOOGLE_COUNT,
      googleMapsUri: GOOGLE_MAPS_URI,
      reviews: [],
      directReviews: [],
      googleReviews: [],
    };
    return res.status(200).json(fallbackPayload);
  }
}
