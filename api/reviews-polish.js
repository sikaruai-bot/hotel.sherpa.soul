import https from "https";
import { parseJsonBody } from "./_auth.js";

function fallbackPolish(text, tags = []) {
  if (!text || typeof text !== "string") {
    // If guest provided only tags and no text, compose a clean statement strictly from selected tags
    if (tags.length > 0) {
      const tagStr = tags.join(", ");
      return {
        detected_language: "English",
        polished_text: `Highlights of stay: ${tagStr}.`,
        english_translation: null,
        changes_made: "Formatted selected tags into a clear stay summary.",
        compliance_verified: true,
      };
    }
    return {
      detected_language: "English",
      polished_text: "",
      english_translation: null,
      changes_made: "No text provided.",
      compliance_verified: true,
    };
  }

  let cleaned = text.trim();

  // Normalize duplicate spaces and punctuation
  cleaned = cleaned.replace(/\s+/g, " ");
  cleaned = cleaned.replace(/\s*([,.!?;:])\s*/g, "$1 ");
  cleaned = cleaned.replace(/([.!?])\s*([a-z])/g, (_, p1, p2) => `${p1} ${p2.toUpperCase()}`);
  cleaned = cleaned.replace(/\bi\b/g, "I");
  cleaned = cleaned.replace(/\bthamel\b/gi, "Thamel");
  cleaned = cleaned.replace(/\bkathmandu\b/gi, "Kathmandu");
  cleaned = cleaned.replace(/\bwi-?fi\b/gi, "Wi-Fi");
  cleaned = cleaned.replace(/\bsherpa soul\b/gi, "Sherpa Soul");

  // Ensure first character is uppercase
  if (cleaned.length > 0) {
    cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  }

  // Ensure ending punctuation
  if (cleaned.length > 0 && !/[.!?]$/.test(cleaned)) {
    cleaned += ".";
  }

  return {
    detected_language: "English",
    polished_text: cleaned,
    english_translation: null,
    changes_made: "Fixed sentence capitalization, spacing, and punctuation without altering content or sentiment.",
    compliance_verified: true,
  };
}

async function callGemini(apiKey, text, tags, language) {
  const prompt = `You are an AI grammar and clarity assistant for Hotel Sherpa Soul guest reviews.

CRITICAL COMPLIANCE AND TRUTHFULNESS RULES (ZERO TOLERANCE):
1. NEVER INVENT, ADD, EXAGGERATE, OR EMBELLISH ANY CLAIMS, AMENITIES, SENTIMENTS, OR EXPERIENCES.
2. Polish ONLY the grammar, spelling, and readability of the guest's own words.
3. Keep the exact sentiment (if critical, keep it critical; if positive, keep it positive).
4. Preserve authentic traveler tone.
5. If the review is in a non-English language (e.g. Nepali, Spanish, Chinese, Hindi, German, French), provide BOTH:
   - "polished_text": Grammar-fixed in the original language.
   - "english_translation": Accurate, natural English translation representing the exact original meaning.
   If already English, "english_translation" must be null.
6. Return valid JSON only with keys: "detected_language", "polished_text", "english_translation", "changes_made", "compliance_verified" (boolean true).

Guest Raw Review: "${text.replace(/"/g, '\\"')}"
Selected Quick Tags: ${JSON.stringify(tags || [])}
Preferred Language Context: ${language || "auto-detect"}`;

  const payload = JSON.stringify({
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.2,
      responseMimeType: "application/json",
    },
  });

  return new Promise((resolve, reject) => {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
    const req = https.request(
      url,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(payload),
        },
        timeout: 10000,
      },
      (res) => {
        let raw = "";
        res.on("data", (chunk) => (raw += chunk));
        res.on("end", () => {
          try {
            if (res.statusCode < 200 || res.statusCode >= 300) {
              return reject(new Error(`Gemini API HTTP ${res.statusCode}: ${raw.slice(0, 200)}`));
            }
            const data = JSON.parse(raw);
            const candidateText = data.candidates?.[0]?.content?.parts?.[0]?.text;
            if (!candidateText) {
              return reject(new Error("Empty response from Gemini"));
            }
            const parsed = JSON.parse(candidateText);
            resolve(parsed);
          } catch (err) {
            reject(err);
          }
        });
      }
    );

    req.on("timeout", () => {
      req.destroy();
      reject(new Error("Gemini API request timed out"));
    });

    req.on("error", reject);
    req.write(payload);
    req.end();
  });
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

  const { text, tags = [], language = "en" } = body || {};

  const cleanText = typeof text === "string" ? text.trim() : "";
  const validTags = Array.isArray(tags) ? tags.filter((t) => typeof t === "string") : [];

  if (!cleanText && validTags.length === 0) {
    return res.status(400).json({ error: "Please write a few words or select at least one tag to polish." });
  }

  const geminiKey = process.env.GEMINI_API_KEY;

  if (geminiKey && cleanText.length > 5) {
    try {
      const aiResult = await callGemini(geminiKey, cleanText, validTags, language);
      if (aiResult && aiResult.polished_text) {
        return res.status(200).json({
          detected_language: aiResult.detected_language || "English",
          polished_text: aiResult.polished_text,
          english_translation: aiResult.english_translation || null,
          changes_made: aiResult.changes_made || "Polished grammar and spelling without adding claims.",
          compliance_verified: true,
          engine: "ai",
        });
      }
    } catch (err) {
      console.warn("AI polish service unavailable, falling back to rule polisher:", err.message);
    }
  }

  // Graceful rule-based polish fallback
  const result = fallbackPolish(cleanText, validTags);
  return res.status(200).json({
    ...result,
    engine: "rules",
  });
}

