import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(__dirname, "..", "..");

export function loadEnvFile() {
  const envPath = path.join(ROOT, ".env");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    const val = line.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
    if (key && val && !process.env[key]) {
      process.env[key] = val;
    }
  }
}

export function readJson(filePath, fallback = null) {
  if (!fs.existsSync(filePath)) return fallback;
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

export function writeJson(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf8");
}

export function decodeHtmlEntities(str = "") {
  return String(str)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    // Invisible direction marks (Al Hadath posts start with &rlm;)
    .replace(/&(rlm|lrm);|&#x200[ef];|&#820[67];|[‎‏]/gi, "")
    .replace(/&laquo;/g, "«")
    .replace(/&raquo;/g, "»")
    .replace(/&hellip;/g, "…")
    .replace(/&[mn]dash;/g, "-")
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

export function stripHtml(html = "") {
  return decodeHtmlEntities(
    String(html)
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/p>/gi, "\n")
      .replace(/<[^>]+>/g, " ")
  )
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function fetchWithTimeout(url, options = {}, timeoutMs = 15000, retries = undefined) {
  const method = String(options.method || "GET").toUpperCase();
  const maxRetries = retries !== undefined ? retries : method === "GET" || method === "HEAD" ? 2 : 0;
  let lastErr;

  for (let attempt = 1; attempt <= maxRetries + 1; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        ...options,
        signal: controller.signal,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
          "Accept-Language": "ar,en;q=0.9",
          ...(options.headers || {}),
        },
      });
      if ((res.status === 502 || res.status === 503 || res.status === 504) && attempt <= maxRetries) {
        console.warn(`⚠️  HTTP ${res.status} on ${url} (attempt ${attempt}/${maxRetries + 1}), retrying...`);
        await sleep(1500 * attempt);
        continue;
      }
      return res;
    } catch (err) {
      lastErr = err;
      if (attempt <= maxRetries) {
        console.warn(`⚠️  Fetch failed on ${url} (${err.message}, attempt ${attempt}/${maxRetries + 1}), retrying...`);
        await sleep(1500 * attempt);
        continue;
      }
      throw lastErr;
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastErr;
}

export const DEFAULT_GEMINI_FALLBACK_MODELS = ["gemini-3.8-flash", "gemini-3.1-flash-lite-preview"];

function isJsonAnswer(data) {
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
  try {
    JSON.parse(text.replace(/^```json\s*/i, "").replace(/```$/i, "").trim());
    return true;
  } catch {
    return false;
  }
}

/**
 * Calls Gemini generateContent with automatic retries on transient 503/429/5xx/timeouts
 * and automatic fallback to free backup text models when the primary model is overloaded.
 * When JSON was asked for, an answer that is not valid JSON is asked again too (2026-12-18: it lost
 * one news video a day). If every try is broken, the last one is returned for the caller to handle.
 */
export async function fetchGeminiContent({
  apiKey,
  model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
  fallbackModels = null,
  body,
  timeoutMs = 60000,
  attemptsPerModel = 3,
  label = "Gemini",
  fetchImpl = fetch,
  sleepImpl = sleep,
}) {
  const envFallbacks = (process.env.GEMINI_FALLBACK_MODELS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const extras = fallbackModels ?? (envFallbacks.length > 0 ? envFallbacks : DEFAULT_GEMINI_FALLBACK_MODELS);
  const models = [...new Set([model, ...extras].filter(Boolean))];
  let lastError = null;
  let brokenAnswer = null;
  const wantsJson = body?.generationConfig?.responseMimeType === "application/json";

  for (const m of models) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${encodeURIComponent(apiKey)}`;
    for (let attempt = 1; attempt <= attemptsPerModel; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await fetchImpl(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          signal: controller.signal,
        });
        if (res.ok) {
          const data = await res.json();
          if (wantsJson && !isJsonAnswer(data)) {
            brokenAnswer = data;
            throw new Error("the answer is not valid JSON");
          }
          if (m !== model) console.log(`ℹ️  ${label}: succeeded using fallback model ${m}`);
          return data;
        }
        const errText = await res.text();
        lastError = new Error(`${label} API error (${res.status}): ${errText}`);
        const retryable = res.status === 429 || res.status === 500 || res.status === 502 || res.status === 503 || res.status === 504;
        if (res.status === 404) {
          console.warn(`⚠️  ${label}: model ${m} unavailable (404), trying next fallback...`);
          break;
        }
        if (!retryable) throw lastError;
        console.warn(`⚠️  ${label} (${m}) returned ${res.status} (attempt ${attempt}/${attemptsPerModel})`);
        if (attempt < attemptsPerModel) await sleepImpl(attempt * 3000);
      } catch (err) {
        if (err === lastError) throw err;
        lastError = err;
        console.warn(`⚠️  ${label} (${m}) request error: ${err.message} (attempt ${attempt}/${attemptsPerModel})`);
        if (attempt < attemptsPerModel) await sleepImpl(attempt * 2000);
      } finally {
        clearTimeout(timer);
      }
    }
  }
  if (brokenAnswer) return brokenAnswer;
  throw lastError || new Error(`${label} API failed on all models`);
}
