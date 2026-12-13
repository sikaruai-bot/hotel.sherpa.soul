import crypto from "crypto";
import { sql } from "./_db.js";

const memoryWindow = new Map();
let tableInitialized = false;

export function getClientIp(req) {
  const xRealIp = req.headers["x-real-ip"];
  if (typeof xRealIp === "string" && xRealIp.trim()) {
    return xRealIp.split(",")[0].trim();
  }
  const xForwardedFor = req.headers["x-forwarded-for"];
  if (typeof xForwardedFor === "string" && xForwardedFor.trim()) {
    return xForwardedFor.split(",")[0].trim();
  }
  return req.socket?.remoteAddress || "unknown";
}

function hashIp(ip) {
  return crypto.createHash("sha256").update(String(ip || "unknown")).digest("hex");
}

function checkMemoryRateLimit(key, maxRequests, windowMs) {
  const now = Date.now();
  const existing = (memoryWindow.get(key) || []).filter((ts) => now - ts < windowMs);
  if (existing.length >= maxRequests) {
    const oldest = existing[0];
    const retryAfterSeconds = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    memoryWindow.set(key, existing);
    return { allowed: false, retryAfterSeconds, count: existing.length };
  }
  existing.push(now);
  memoryWindow.set(key, existing);
  return { allowed: true, retryAfterSeconds: 0, count: existing.length };
}

/**
 * Persistent per-IP sliding-window rate limiter backed by Neon Postgres with in-memory fallback.
 */
export async function checkRateLimit(req, { endpoint, maxRequests = 3, windowMinutes = 10 } = {}) {
  const clientIp = getClientIp(req);
  const ipHash = hashIp(clientIp);
  const windowMs = windowMinutes * 60 * 1000;
  const memKey = `${endpoint}:${ipHash}`;

  const memCheck = checkMemoryRateLimit(memKey, maxRequests, windowMs);
  if (!memCheck.allowed) {
    return memCheck;
  }

  if (!process.env.DATABASE_URL) {
    return memCheck;
  }

  try {
    if (!tableInitialized) {
      await sql`
        CREATE TABLE IF NOT EXISTS api_rate_limits (
          id SERIAL PRIMARY KEY,
          ip_hash TEXT NOT NULL,
          endpoint TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_api_rate_limits_lookup
        ON api_rate_limits (ip_hash, endpoint, created_at DESC)
      `;
      tableInitialized = true;
    }

    const cutoffIso = new Date(Date.now() - windowMs).toISOString();

    // Opportunistically purge expired rows older than 1 hour (~10% of calls)
    if (Math.random() < 0.1) {
      const purgeIso = new Date(Date.now() - 60 * 60 * 1000).toISOString();
      await sql`DELETE FROM api_rate_limits WHERE created_at < ${purgeIso}`;
    }

    const rows = await sql`
      SELECT created_at
      FROM api_rate_limits
      WHERE ip_hash = ${ipHash}
        AND endpoint = ${endpoint}
        AND created_at >= ${cutoffIso}::timestamptz
      ORDER BY created_at ASC
    `;

    if (rows.length >= maxRequests) {
      const oldestMs = new Date(rows[0].created_at).getTime();
      const retryAfterSeconds = Math.max(1, Math.ceil((windowMs - (Date.now() - oldestMs)) / 1000));
      return { allowed: false, retryAfterSeconds, count: rows.length };
    }

    await sql`
      INSERT INTO api_rate_limits (ip_hash, endpoint)
      VALUES (${ipHash}, ${endpoint})
    `;

    return { allowed: true, retryAfterSeconds: 0, count: rows.length + 1 };
  } catch (err) {
    console.warn("Rate limit DB check fallback to memory:", err.message);
    return memCheck;
  }
}

/**
 * Verifies Cloudflare Turnstile or Google reCAPTCHA v3 token when secret key is configured.
 */
export async function verifyCaptchaToken(token, remoteIp) {
  const turnstileSecret = process.env.TURNSTILE_SECRET_KEY;
  const recaptchaSecret = process.env.RECAPTCHA_SECRET_KEY;

  if (!turnstileSecret && !recaptchaSecret) {
    return { enabled: false, valid: true };
  }

  if (!token || typeof token !== "string") {
    return { enabled: true, valid: false, reason: "Missing bot verification token" };
  }

  if (turnstileSecret) {
    try {
      const form = new URLSearchParams();
      form.append("secret", turnstileSecret);
      form.append("response", token);
      if (remoteIp && remoteIp !== "unknown") form.append("remoteip", remoteIp);

      const resp = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
        method: "POST",
        body: form,
      });
      const data = await resp.json();
      return {
        enabled: true,
        valid: Boolean(data?.success),
        reason: data?.success ? null : "Turnstile verification failed",
      };
    } catch (err) {
      console.error("Turnstile verification error:", err);
      return { enabled: true, valid: false, reason: "Turnstile verification error" };
    }
  }

  try {
    const form = new URLSearchParams();
    form.append("secret", recaptchaSecret);
    form.append("response", token);
    if (remoteIp && remoteIp !== "unknown") form.append("remoteip", remoteIp);

    const resp = await fetch("https://www.google.com/recaptcha/api/siteverify", {
      method: "POST",
      body: form,
    });
    const data = await resp.json();
    const scoreOk = typeof data?.score !== "number" || data.score >= 0.5;
    return {
      enabled: true,
      valid: Boolean(data?.success) && scoreOk,
      reason: Boolean(data?.success) && scoreOk ? null : "reCAPTCHA verification failed",
    };
  } catch (err) {
    console.error("reCAPTCHA verification error:", err);
    return { enabled: true, valid: false, reason: "reCAPTCHA verification error" };
  }
}
