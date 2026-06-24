// Vercel serverless function — export waitlist signups (admin only)
//
// Protected by a secret. Set ADMIN_TOKEN in your Vercel project env, then call:
//   GET /api/admin/export?token=YOUR_TOKEN          → JSON
//   GET /api/admin/export?token=YOUR_TOKEN&format=csv → CSV download

const REST_URL =
  process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "";
const REST_TOKEN =
  process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "";
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || "";

async function redis(command) {
  const res = await fetch(REST_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${REST_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
  });
  if (!res.ok) throw new Error(`Redis ${res.status}: ${await res.text()}`);
  return (await res.json()).result;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (!ADMIN_TOKEN) {
    return res.status(503).json({ error: "ADMIN_TOKEN is not configured." });
  }
  const token = (req.query && req.query.token) || "";
  if (token !== ADMIN_TOKEN) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  if (!REST_URL || !REST_TOKEN) {
    return res.status(503).json({ error: "No storage configured." });
  }

  try {
    const emails = (await redis(["SMEMBERS", "waitlist:emails"])) || [];
    const metaList = emails.length
      ? await redis(["HMGET", "waitlist:meta", ...emails])
      : [];

    const rows = emails.map((email, i) => {
      let meta = {};
      try { meta = metaList[i] ? JSON.parse(metaList[i]) : {}; } catch {}
      return {
        email,
        source: meta.source || "",
        joinedAt: meta.joinedAt || "",
      };
    });
    rows.sort((a, b) => (a.joinedAt < b.joinedAt ? 1 : -1));

    if ((req.query && req.query.format) === "csv") {
      const header = "email,source,joinedAt\n";
      const csv =
        header +
        rows
          .map((r) => `${r.email},${r.source},${r.joinedAt}`)
          .join("\n");
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader(
        "Content-Disposition",
        'attachment; filename="flowgenix-waitlist.csv"'
      );
      return res.status(200).send(csv);
    }

    return res.status(200).json({ count: rows.length, signups: rows });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
