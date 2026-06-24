// Vercel serverless function — Flowgenix waitlist
//
// Storage: Upstash Redis (REST). Connect a Vercel KV / Upstash store to this
// project and the env vars below get injected automatically. No code changes.
//
//   KV_REST_API_URL        or  UPSTASH_REDIS_REST_URL
//   KV_REST_API_TOKEN      or  UPSTASH_REDIS_REST_TOKEN
//
// Until a store is connected, signups are accepted but logged only (so the
// page still works in preview). Connect a store before launch to persist them.

const REST_URL =
  process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "";
const REST_TOKEN =
  process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "";

const EMAILS_KEY = "waitlist:emails"; // set of normalized emails (dedupe + count)
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function redis(command) {
  if (!REST_URL || !REST_TOKEN) return { configured: false, result: null };
  const res = await fetch(REST_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${REST_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Redis ${res.status}: ${text}`);
  }
  const data = await res.json();
  return { configured: true, result: data.result };
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  // GET → return current waitlist count (used by the page for social proof)
  if (req.method === "GET") {
    try {
      const { configured, result } = await redis(["SCARD", EMAILS_KEY]);
      return res.status(200).json({
        count: configured ? Number(result) || 0 : 0,
        configured,
      });
    } catch (err) {
      return res.status(200).json({ count: 0, configured: false });
    }
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  // Parse body (Vercel parses JSON automatically, but be defensive)
  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  body = body || {};

  const email = String(body.email || "").trim().toLowerCase();
  const source = String(body.source || "unknown").slice(0, 60);

  if (!EMAIL_RE.test(email) || email.length > 254) {
    return res.status(400).json({ error: "Please enter a valid email address." });
  }

  try {
    if (!REST_URL || !REST_TOKEN) {
      // No store connected yet — accept gracefully so the page works in preview.
      console.log(`[waitlist] (no store) signup: ${email} via ${source}`);
      return res.status(200).json({ ok: true, persisted: false, alreadyJoined: false });
    }

    // SADD returns 1 if newly added, 0 if already present.
    const added = await redis(["SADD", EMAILS_KEY, email]);
    const alreadyJoined = Number(added.result) === 0;

    if (!alreadyJoined) {
      // Store metadata for the new signup.
      const meta = JSON.stringify({
        email,
        source,
        joinedAt: new Date().toISOString(),
        ua: String(req.headers["user-agent"] || "").slice(0, 200),
      });
      await redis(["HSET", "waitlist:meta", email, meta]);
    }

    const countRes = await redis(["SCARD", EMAILS_KEY]);
    const count = Number(countRes.result) || 0;

    return res.status(200).json({ ok: true, persisted: true, alreadyJoined, count });
  } catch (err) {
    console.error("[waitlist] error:", err.message);
    return res.status(500).json({ error: "Could not save your signup. Please try again." });
  }
}
