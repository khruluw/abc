const { kvCommand, kvMulti, scoped } = require("./_kv");

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    res.status(405).json({ error: "Method not allowed." });
    return;
  }

  const expectedToken = process.env.VISITOR_ADMIN_TOKEN;
  const providedToken = String(req.headers["x-admin-token"] || req.query.token || "");

  if (!expectedToken || providedToken !== expectedToken) {
    res.status(401).json({ error: "Unauthorized." });
    return;
  }

  try {
    const ids = await kvCommand("SMEMBERS", scoped("visitor_ids"));
    if (!ids || !ids.length) {
      res.status(200).json({ visitors: [] });
      return;
    }

    const records = await kvMulti(ids.map((id) => ["GET", scoped(`visitor:${id}`)]));
    const visitors = records
      .filter(Boolean)
      .map((entry) => JSON.parse(entry))
      .sort((a, b) => new Date(b.lastSeen || 0).getTime() - new Date(a.lastSeen || 0).getTime());

    res.status(200).json({ visitors });
  } catch (error) {
    res.status(500).json({
      error: error.message || "Failed to load visitors."
    });
  }
};
