(function () {
  const tokenInput = document.getElementById("token-input");
  const tokenSave = document.getElementById("token-save");
  const messageBox = document.getElementById("message-box");
  const visitorGrid = document.getElementById("visitor-grid");
  const uniqueCount = document.getElementById("unique-count");
  const loadCount = document.getElementById("load-count");
  const latestVisit = document.getElementById("latest-visit");

  function escapeHtml(value) {
    return String(value || "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function readToken() {
    const queryToken = new URLSearchParams(window.location.search).get("token");
    if (queryToken) {
      window.localStorage.setItem("april_admin_token", queryToken);
      return queryToken;
    }

    return window.localStorage.getItem("april_admin_token") || "";
  }

  function writeToken(token) {
    if (token) {
      window.localStorage.setItem("april_admin_token", token);
    }
  }

  function formatDate(value) {
    if (!value) {
      return "-";
    }

    return new Date(value).toLocaleString();
  }

  function setMessage(message) {
    messageBox.textContent = message;
  }

  function renderVisitors(payload) {
    const visitors = payload.visitors || [];
    const totalLoads = visitors.reduce(function (sum, visitor) {
      return sum + (visitor.visits || 0);
    }, 0);
    const newest = visitors[0] ? formatDate(visitors[0].lastSeen) : "-";

    uniqueCount.textContent = String(visitors.length);
    loadCount.textContent = String(totalLoads);
    latestVisit.textContent = newest;

    if (!visitors.length) {
      visitorGrid.innerHTML = '<div class="empty-state">No visitors recorded yet.</div>';
      setMessage("The dashboard is connected, but there are no tracked visitors yet.");
      return;
    }

    setMessage("Showing the most recent unique visitors. Repeat visits update the same visitor card.");
    visitorGrid.innerHTML = visitors
      .map(function (visitor) {
        const title = visitor.location && visitor.location.city ? `${visitor.location.city}, ${visitor.location.country || ""}` : visitor.ip || "Unknown visitor";
        const browser = [visitor.browser, visitor.os].filter(Boolean).join(" / ") || "Unknown browser";
        const location = [
          visitor.location && visitor.location.city,
          visitor.location && visitor.location.region,
          visitor.location && visitor.location.country
        ].filter(Boolean).join(", ") || "Unknown location";

        return `
          <article class="visitor-card">
            <header>
              <div>
                <h2>${escapeHtml(title)}</h2>
                <p class="dashboard-copy">${escapeHtml(visitor.page || "/")}</p>
              </div>
              <span class="visitor-tag">${escapeHtml(visitor.device || "device")}</span>
            </header>
            <div class="visitor-meta">
              <div>
                <span>IP address</span>
                <strong>${escapeHtml(visitor.ip || "Unknown")}</strong>
              </div>
              <div>
                <span>Location</span>
                <strong>${escapeHtml(location)}</strong>
              </div>
              <div>
                <span>Browser</span>
                <strong>${escapeHtml(browser)}</strong>
              </div>
              <div>
                <span>Visits</span>
                <strong>${escapeHtml(visitor.visits || 0)}</strong>
              </div>
              <div>
                <span>First seen</span>
                <strong>${escapeHtml(formatDate(visitor.firstSeen))}</strong>
              </div>
              <div>
                <span>Last seen</span>
                <strong>${escapeHtml(formatDate(visitor.lastSeen))}</strong>
              </div>
              <div>
                <span>Referrer</span>
                <strong>${escapeHtml(visitor.referrer || "Direct / none")}</strong>
              </div>
              <div>
                <span>Visitor ID</span>
                <strong>${escapeHtml(visitor.id || "-")}</strong>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  async function loadVisitors(token) {
    if (!token) {
      setMessage("Enter your admin token to load the dashboard.");
      return;
    }

    setMessage("Loading visitor data...");

    try {
      const response = await fetch("/api/visitors", {
        headers: {
          "x-admin-token": token
        }
      });

      if (response.status === 401) {
        setMessage("That token was rejected. Check VISITOR_ADMIN_TOKEN and try again.");
        visitorGrid.innerHTML = "";
        return;
      }

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error || "Failed to load visitors.");
      }

      renderVisitors(payload);
    } catch (error) {
      setMessage(error.message || "Failed to load visitors.");
      visitorGrid.innerHTML = "";
    }
  }

  tokenInput.value = readToken();
  tokenSave.addEventListener("click", function () {
    const token = tokenInput.value.trim();
    writeToken(token);
    loadVisitors(token);
  });

  tokenInput.addEventListener("keydown", function (event) {
    if (event.key === "Enter") {
      event.preventDefault();
      tokenSave.click();
    }
  });

  if (tokenInput.value.trim()) {
    loadVisitors(tokenInput.value.trim());
  }
})();
