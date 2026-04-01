const { kvCommand, kvMulti, scoped } = require("./_kv");

function readBody(req) {
  if (!req.body) {
    return {};
  }

  if (typeof req.body === "string") {
    try {
      return JSON.parse(req.body);
    } catch (_error) {
      return {};
    }
  }

  return req.body;
}

function firstIp(headerValue) {
  if (!headerValue) {
    return "";
  }

  return String(headerValue).split(",")[0].trim();
}

function parseBrowser(userAgent) {
  const value = userAgent || "";

  if (/Edg\//.test(value)) return "Edge";
  if (/Chrome\//.test(value) && !/Edg\//.test(value)) return "Chrome";
  if (/Safari\//.test(value) && !/Chrome\//.test(value)) return "Safari";
  if (/Firefox\//.test(value)) return "Firefox";
  return "Unknown";
}

function parseOs(userAgent) {
  const value = userAgent || "";

  if (/Windows/i.test(value)) return "Windows";
  if (/Android/i.test(value)) return "Android";
  if (/iPhone|iPad|iPod/i.test(value)) return "iOS";
  if (/Mac OS X|Macintosh/i.test(value)) return "macOS";
  if (/Linux/i.test(value)) return "Linux";
  return "Unknown";
}

function parseDevice(userAgent) {
  const value = userAgent || "";

  if (/iPhone|Android.+Mobile|Windows Phone/i.test(value)) return "mobile";
  if (/iPad|Tablet|Android/i.test(value)) return "tablet";
  return "desktop";
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed." });
    return;
  }

  try {
    const body = readBody(req);
    const visitorId = String(body.visitorId || "").trim();
    const page = String(body.page || "/").slice(0, 200);
    const referrer = body.referrer ? String(body.referrer).slice(0, 500) : "";

    if (!visitorId || visitorId.length < 8) {
      res.status(400).json({ error: "Missing or invalid visitorId." });
      return;
    }

    const ip = firstIp(req.headers["x-forwarded-for"]);
    const userAgent = String(req.headers["user-agent"] || "");
    const now = new Date().toISOString();

    const [added, existingRaw] = await kvMulti([
      ["SADD", scoped("visitor_ids"), visitorId],
      ["GET", scoped(`visitor:${visitorId}`)]
    ]);

    let record = existingRaw ? JSON.parse(existingRaw) : null;

    if (!record) {
      record = {
        id: visitorId,
        firstSeen: now,
        visits: 0
      };
    }

    record.page = page;
    record.referrer = referrer || record.referrer || "";
    record.lastSeen = now;
    record.visits = Number(record.visits || 0) + 1;
    record.ip = ip || record.ip || "";
    record.browser = parseBrowser(userAgent);
    record.os = parseOs(userAgent);
    record.device = parseDevice(userAgent);
    record.userAgent = userAgent;
    record.location = {
      city: String(req.headers["x-vercel-ip-city"] || ""),
      region: String(req.headers["x-vercel-ip-country-region"] || ""),
      country: String(req.headers["x-vercel-ip-country"] || "")
    };

    await kvCommand("SET", scoped(`visitor:${visitorId}`), JSON.stringify(record));

    res.status(200).json({
      ok: true,
      unique: added === 1,
      visits: record.visits
    });
  } catch (error) {
    res.status(500).json({
      error: error.message || "Tracking failed."
    });
  }
};
