import { sql } from "./_db.js";
import { parseJsonBody } from "./_auth.js";
import { checkRateLimit, getClientIp, verifyCaptchaToken } from "./_rateLimit.js";

function anonymizeName(name) {
  if (!name || typeof name !== "string") return "Verified Guest";
  const trimmed = name.trim();
  if (!trimmed || trimmed.toLowerCase().includes("unknown")) return "Verified Guest";
  const parts = trimmed.split(/\s+/);
  if (parts.length === 1) return parts[0];
  const first = parts[0];
  const lastInitial = parts[parts.length - 1].charAt(0).toUpperCase();
  return `${first} ${lastInitial}.`;
}

function formatStayMonth(dateStr) {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  let body;
  try {
    body = await parseJsonBody(req);
  } catch (err) {
    return res.status(400).json({ error: "Malformed JSON payload" });
  }

  const {
    reservationId,
    bookingReference,
    rating,
    tags = [],
    originalText = "",
    finalText,
    originalLanguage = "en",
    polishedText = null,
    englishTranslation = null,
    aiPolished = false,
    aiAuditTrail = null,
    consentConfirmed = false,
    honeypot = "", // Bot trap
    website_hp = "", // Alternate honeypot field
    formRenderedAt = null,
    captchaToken = null,
  } = body || {};

  // 1. Honeypot & fast-submit bot trap
  const isTooFast =
    typeof formRenderedAt === "number" &&
    formRenderedAt > 0 &&
    Date.now() - formRenderedAt < 1500;
  if (honeypot || website_hp || isTooFast) {
    // Signal botFiltered so client never dispatches GA4 review_submit
    return res.status(200).json({ success: false, botFiltered: true, message: "Review received." });
  }

  // 2. Per-IP Rate Limit: max 3 submissions per 10 minutes
  const rateCheck = await checkRateLimit(req, {
    endpoint: "reviews-submit",
    maxRequests: 3,
    windowMinutes: 10,
  });
  if (!rateCheck.allowed) {
    res.setHeader("Retry-After", String(rateCheck.retryAfterSeconds));
    return res.status(429).json({
      error: "Too many review submissions from this IP. Please wait 10 minutes and try again.",
    });
  }

  // 3. Turnstile / reCAPTCHA verification (enforced when secret env key is configured)
  const captchaCheck = await verifyCaptchaToken(captchaToken, getClientIp(req));
  if (captchaCheck.enabled && !captchaCheck.valid) {
    return res.status(403).json({
      error: "Human verification failed. Please complete the security check and try again.",
    });
  }

  // Mandatory rating check
  const ratingNum = parseInt(rating, 10);
  if (isNaN(ratingNum) || ratingNum < 1 || ratingNum > 5) {
    return res.status(400).json({ error: "Star rating must be between 1 and 5." });
  }

  // Mandatory consent confirmation
  if (!consentConfirmed) {
    return res.status(400).json({ error: "You must confirm that this is your genuine stay experience." });
  }

  // Clean and validate text
  const cleanFinalText = typeof finalText === "string" ? finalText.trim() : "";
  const validTags = Array.isArray(tags) ? tags.filter((t) => typeof t === "string") : [];

  if (!cleanFinalText && validTags.length === 0) {
    return res.status(400).json({ error: "Please write a review comment or select at least one stay tag." });
  }

  const submissionText = cleanFinalText || `Highlights: ${validTags.join(", ")}.`;

  if (submissionText.length > 2500) {
    return res.status(400).json({ error: "Review text must be under 2,500 characters." });
  }

  // Verified stay verification against PMS Reservation table
  const refLookup = (reservationId || bookingReference || "").trim();
  if (!refLookup) {
    return res.status(400).json({ error: "Booking confirmation number is required to verify your stay." });
  }

  try {
    const resRows = await sql`
      SELECT 
        r.id as reservation_id,
        r.status as stay_status,
        r."checkInDate",
        r."checkOutDate",
        r."roomId",
        r."roomTypeId",
        g.id as guest_id,
        g.name as guest_name,
        g."fullName" as guest_full_name,
        g.nationality as guest_country,
        rt.name as room_type_direct,
        rm_rt.name as room_type_via_room,
        rm."roomNumber"
      FROM "Reservation" r
      LEFT JOIN "Guest" g ON r."guestId" = g.id
      LEFT JOIN "RoomType" rt ON r."roomTypeId" = rt.id
      LEFT JOIN "Room" rm ON r."roomId" = rm.id
      LEFT JOIN "RoomType" rm_rt ON rm."roomTypeId" = rm_rt.id
      WHERE (
        r.id = ${refLookup}
        OR LOWER(COALESCE(r."reservationNumber", '')) = LOWER(${refLookup})
        OR LOWER(COALESCE(r."otaConfirmNum", '')) = LOWER(${refLookup})
        OR LOWER(COALESCE(r."externalBookingId", '')) = LOWER(${refLookup})
      )
      LIMIT 1
    `;

    if (resRows.length === 0) {
      return res.status(404).json({
        error: "Verified stay not found. Please provide a valid booking reference number from your confirmation.",
      });
    }

    const matchedRes = resRows[0];

    // Check for existing review
    const existing = await sql`
      SELECT id FROM reviews WHERE reservation_id = ${matchedRes.reservation_id} LIMIT 1
    `;
    if (existing.length > 0) {
      return res.status(409).json({
        error: "A review for this reservation has already been submitted.",
      });
    }

    const rawName = matchedRes.guest_name || matchedRes.guest_full_name || "Verified Guest";
    const displayName = anonymizeName(rawName);
    const country = matchedRes.guest_country || null;
    const roomType = matchedRes.room_type_direct || matchedRes.room_type_via_room || (matchedRes.roomNumber ? `Room ${matchedRes.roomNumber}` : "Guest Room");
    const stayMonth = formatStayMonth(matchedRes.checkInDate || matchedRes.checkOutDate);

    // Build audit trail payload
    const auditRecord = {
      submittedAt: new Date().toISOString(),
      originalText: originalText || submissionText,
      polishedText: polishedText || null,
      englishTranslation: englishTranslation || null,
      aiPolished: Boolean(aiPolished),
      aiAuditTrail: aiAuditTrail || null,
      consentRecorded: true,
      clientIpPrefix: (req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "").split(",")[0].trim().slice(0, 16),
    };

    // Insert review into reviews table with status = 'pending'
    const insertResult = await sql`
      INSERT INTO reviews (
        reservation_id,
        guest_id,
        guest_name,
        display_name,
        country,
        room_type,
        stay_month,
        rating,
        tags,
        original_text,
        original_language,
        polished_text,
        english_translation,
        final_text,
        ai_polished,
        ai_audit_trail,
        status,
        is_verified_stay
      ) VALUES (
        ${matchedRes.reservation_id},
        ${matchedRes.guest_id || null},
        ${rawName},
        ${displayName},
        ${country},
        ${roomType},
        ${stayMonth},
        ${ratingNum},
        ${JSON.stringify(validTags)},
        ${originalText || submissionText},
        ${originalLanguage || "en"},
        ${polishedText},
        ${englishTranslation},
        ${submissionText},
        ${Boolean(aiPolished)},
        ${JSON.stringify(auditRecord)},
        'pending',
        true
      )
      RETURNING id, display_name, rating, status, created_at
    `;

    const inserted = insertResult[0];

    return res.status(201).json({
      success: true,
      message: "Thank you for sharing your experience! Your review has been submitted and will appear on the Reviews page following front-desk moderation.",
      reviewId: inserted.id,
      displayName: inserted.display_name,
      rating: inserted.rating,
      status: inserted.status,
    });
  } catch (err) {
    console.error("POST /api/reviews-submit error:", err);
    return res.status(500).json({ error: "Failed to save review. Please try again shortly." });
  }
}

