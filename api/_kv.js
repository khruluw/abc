const SITE_KEY = process.env.VISITOR_SITE_KEY || "april-prank";

function getConfig() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!url || !token) {
    throw new Error("Missing KV_REST_API_URL/KV_REST_API_TOKEN or UPSTASH_REDIS_REST_URL/UPSTASH_REDIS_REST_TOKEN.");
  }

  return { url, token };
}

function scoped(key) {
  return `${SITE_KEY}:${key}`;
}

async function kvMulti(commands) {
  const { url, token } = getConfig();
  const response = await fetch(`${url}/multi-exec`, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(commands)
  });
  const payload = await response.json();

  if (!response.ok) {
    throw new Error(payload.error || "KV request failed.");
  }

  return payload.map((entry) => {
    if (entry.error) {
      throw new Error(entry.error);
    }

    return entry.result;
  });
}

async function kvCommand(command, ...args) {
  const results = await kvMulti([[command, ...args]]);
  return results[0];
}

module.exports = {
  kvCommand,
  kvMulti,
  scoped
};
