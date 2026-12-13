import { sql } from "./_db.js";
import { parseJsonBody } from "./_auth.js";
import { checkRateLimit } from "./_rateLimit.js";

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
    return res.status(400).json({ error: "Malformed request payload" });
  }

  const { bookingReference, emailOrPhone, honeypot = "", website_hp = "" } = body || {};

  if (honeypot || website_hp) {
    return res.status(400).json({ verified: false, error: "Invalid verification request" });
  }

  // Rate limit booking verification lookups (max 10 per IP in 10 minutes)
  const rateCheck = await checkRateLimit(req, {
    endpoint: "reviews-verify",
    maxRequests: 10,
    windowMinutes: 10,
  });
  if (!rateCheck.allowed) {
    res.setHeader("Retry-After", String(rateCheck.retryAfterSeconds));
    return res.status(429).json({
      verified: false,
      error: "Too many verification attempts. Please wait 10 minutes and try again.",
    });
  }

  if (!bookingReference || typeof bookingReference !== "string") {
    return res.status(400).json({ error: "Booking reference or reservation number is required" });
  }

  const refClean = bookingReference.trim();
  const contactClean = typeof emailOrPhone === "string" ? emailOrPhone.trim().toLowerCase() : "";

  try {
    // 1. Search for matching reservation in PMS
    const rows = await sql`
      SELECT 
        r.id as reservation_id,
        r."reservationNumber",
        r."otaConfirmNum",
        r."externalBookingId",
        r.status as stay_status,
        r."checkInDate",
        r."checkOutDate",
        r."roomId",
        r."roomTypeId",
        g.id as guest_id,
        g.name as guest_name,
        g."fullName" as guest_full_name,
        g.email as guest_email,
        g."phoneNumber" as guest_phone,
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
        r.id = ${refClean}
        OR LOWER(COALESCE(r."reservationNumber", '')) = LOWER(${refClean})
        OR LOWER(COALESCE(r."otaConfirmNum", '')) = LOWER(${refClean})
        OR LOWER(COALESCE(r."externalBookingId", '')) = LOWER(${refClean})
      )
      LIMIT 1
    `;

    if (rows.length === 0) {
      return res.status(404).json({
        verified: false,
        error: "Booking reference not found in hotel records. Please double-check your confirmation number.",
      });
    }

    const row = rows[0];

    // Optional email/phone verification check if supplied by guest
    if (contactClean) {
      const gEmail = (row.guest_email || "").toLowerCase();
      const gPhone = (row.guest_phone || "").replace(/[^0-9]/g, "");
      const inputDigits = contactClean.replace(/[^0-9]/g, "");

      const emailMatches = gEmail && gEmail.includes(contactClean);
      const phoneMatches = inputDigits.length >= 6 && gPhone.includes(inputDigits);

      if (!emailMatches && !phoneMatches) {
        return res.status(403).json({
          verified: false,
          error: "Booking found, but the provided email or phone does not match this reservation.",
        });
      }
    }

    // 2. Check if a review has already been submitted for this reservation
    const existingReviews = await sql`
      SELECT id, status, created_at 
      FROM reviews 
      WHERE reservation_id = ${row.reservation_id}
      LIMIT 1
    `;

    if (existingReviews.length > 0) {
      return res.status(409).json({
        verified: false,
        alreadySubmitted: true,
        error: "A review has already been submitted for this stay.",
      });
    }

    const rawName = row.guest_name || row.guest_full_name || "Verified Guest";
    const displayName = anonymizeName(rawName);
    const roomType = row.room_type_direct || row.room_type_via_room || (row.roomNumber ? `Room ${row.roomNumber}` : "Hotel Sherpa Soul Guest Room");
    const stayMonth = formatStayMonth(row.checkInDate || row.checkOutDate);

    return res.status(200).json({
      verified: true,
      reservationId: row.reservation_id,
      guestId: row.guest_id || null,
      guestName: rawName,
      displayName,
      country: row.guest_country || null,
      roomType,
      stayMonth,
      stayStatus: row.stay_status,
      checkInDate: row.checkInDate,
      checkOutDate: row.checkOutDate,
    });
  } catch (err) {
    console.error("GET /api/reviews-verify error:", err);
    return res.status(500).json({ error: "Failed to verify reservation against hotel records" });
  }
}

