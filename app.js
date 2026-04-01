(function () {
  const terminal = document.getElementById("terminal");
  const traceList = document.getElementById("trace-list");
  const notesList = document.getElementById("notes-list");
  const incidentBanner = document.getElementById("incident-banner");
  const shell = document.getElementById("shell");
  const breakupCanvas = document.getElementById("breakup-canvas");
  const sessionChip = document.getElementById("session-chip");
  const uptimeChip = document.getElementById("uptime-chip");
  const modeChip = document.getElementById("mode-chip");
  const integrity = document.getElementById("integrity");
  const packetLoss = document.getElementById("packet-loss");
  const analyzer = document.getElementById("analyzer");
  const containment = document.getElementById("containment");

  const bootTime = Date.now();
  const terminalLines = [];
  const traceItems = [];
  const subsystems = ["AUTH", "EDGE", "ROUTE", "IDS", "TLS", "CACHE", "PROC", "REND"];
  const logTemplates = [
    { level: "INFO", message: "Session cache rotated, delta hash {{hex}} accepted." },
    { level: "INFO", message: "Beacon from relay {{host}} arrived in {{ms}}ms." },
    { level: "INFO", message: "Route table synced across {{count}} peers." },
    { level: "INFO", message: "TLS fingerprint matched allowlist entry {{hex}}." },
    { level: "WARN", message: "Unexpected retry burst on {{host}} exceeded baseline by {{count}}%." },
    { level: "WARN", message: "Privilege token on worker {{count}} requested revalidation." },
    { level: "WARN", message: "Anomaly score rose to {{count}}/100 during packet sweep." },
    { level: "ALERT", message: "Signature drift detected near {{host}} with checksum {{hex}}." },
    { level: "ALERT", message: "Outbound request pattern no longer matches trusted profile {{hex}}." }
  ];
  const chaosTemplates = [
    { level: "WARN", message: "Replay storm expanding across {{count}} mirrored channels." },
    { level: "ALERT", message: "Containment lag detected while queue depth hit {{count}}x baseline." },
    { level: "ALERT", message: "Session forks observed on {{host}} with volatile token chain {{hex}}." },
    { level: "ALERT", message: "Viewport tearing detected at {{ms}}ms render latency." },
    { level: "ALERT", message: "Pixel lattice drift now exceeding accepted tolerance by {{count}}%." }
  ];
  const traceTemplates = [
    { title: "Edge Relay", body: "Relay cluster still responds, but jitter is climbing on the external hop." },
    { title: "Auth Sweep", body: "Token reuse stayed low until the anomaly burst crossed the local threshold." },
    { title: "TLS Handshake", body: "Negotiation completed, though one chain required deeper inspection." },
    { title: "Containment", body: "Local firewall rules are ready to isolate this node if the pattern repeats." }
  ];
  const noteTemplates = [
    "No user-facing downtime observed. Monitoring remains local to this node.",
    "Sequence looks automated rather than manual. Repetition interval is consistent.",
    "Persistence markers are weak, suggesting reconnaissance instead of full compromise.",
    "Lockdown will stay staged unless anomaly score clears for two consecutive sweeps."
  ];

  function pad(value) {
    return String(value).padStart(2, "0");
  }

  function formatClock(date) {
    return [pad(date.getHours()), pad(date.getMinutes()), pad(date.getSeconds())].join(":");
  }

  function formatDuration(ms) {
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }

  function randomFrom(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function hexChunk(length) {
    const chars = "0123456789abcdef";
    let output = "";
    for (let index = 0; index < length; index += 1) {
      output += chars[Math.floor(Math.random() * chars.length)];
    }
    return output;
  }

  function replaceTokens(message) {
    return message
      .replaceAll("{{hex}}", hexChunk(8))
      .replaceAll("{{host}}", `relay-${Math.floor(Math.random() * 9) + 1}.edge`)
      .replaceAll("{{ms}}", String(Math.floor(Math.random() * 90) + 12))
      .replaceAll("{{count}}", String(Math.floor(Math.random() * 40) + 3));
  }

  function lineClass(level) {
    if (level === "ALERT") {
      return "line-danger";
    }
    if (level === "WARN") {
      return "line-warn";
    }
    return "line-ok";
  }

  function appendLine(level, subsystem, message) {
    const now = new Date();
    const line = `<span class="line-info">[${formatClock(now)}]</span> <span class="${lineClass(level)}">${level.padEnd(5, " ")}</span> <span class="line-info">${subsystem}</span> ${message}`;
    terminalLines.push(line);

    const maxLines = window.innerWidth < 900 ? 24 : 34;
    if (terminalLines.length > maxLines) {
      terminalLines.shift();
    }

    terminal.innerHTML = terminalLines.join("\n");
  }

  function renderTrace(title, body) {
    traceItems.unshift({ title, body });
    traceItems.splice(4);
    traceList.innerHTML = traceItems
      .map((item) => `<article class="trace-card"><strong>${item.title}</strong>${item.body}</article>`)
      .join("");
  }

  function renderNotes() {
    notesList.innerHTML = noteTemplates
      .map((note) => `<article class="trace-card">${note}</article>`)
      .join("");
  }

  function setShake(level) {
    document.body.classList.remove("shake-pre", "shake-soft", "shake-mid", "shake-hard");
    if (level) {
      document.body.classList.add(level);
    }
  }

  function setStatus(element, text, tone) {
    element.textContent = text;
    element.className = tone ? tone : "";
  }

  function updateTelemetry(cycle) {
    const anomaly = cycle > 4;
    const critical = cycle > 10;

    setStatus(integrity, critical ? "fractured" : anomaly ? "degraded" : "stable", critical ? "danger" : anomaly ? "warn" : "");
    setStatus(packetLoss, anomaly ? (critical ? `${(Math.random() * 8 + 5).toFixed(1)}%` : `${(Math.random() * 2.5 + 1.1).toFixed(1)}%`) : `${(Math.random() * 0.4 + 0.1).toFixed(1)}%`, critical ? "danger" : anomaly ? "warn" : "");
    setStatus(analyzer, critical ? "overrun" : anomaly ? "deep inspect" : "baseline", critical ? "danger" : anomaly ? "warn" : "");
    setStatus(containment, critical ? "failing closed" : anomaly ? "engaged" : "armed", critical ? "danger" : anomaly ? "warn" : "");
    modeChip.textContent = critical ? "Mode: uncontrolled surge" : anomaly ? "Mode: active analysis" : "Mode: passive monitor";
  }

  function seedBootLog() {
    [
      ["INFO", "BOOT", "APRIL console attached to node-04 and waiting for stream."],
      ["INFO", "NET", "Telemetry channel established with mirrored packet capture."],
      ["INFO", "IDS", "Rule pack loaded: baseline-watch v4.9 / passive thresholds armed."],
      ["INFO", "AUTH", "Audit context hydrated from previous warm session."]
    ].forEach((entry) => appendLine(entry[0], entry[1], entry[2]));
  }

  function tickUptime() {
    uptimeChip.textContent = `Uptime: ${formatDuration(Date.now() - bootTime)}`;
  }

  function getOrCreateVisitorId() {
    const storageKey = "april_prank_visitor_id";
    const cookieName = "april_prank_visitor_id";
    const cookieMatch = document.cookie.match(new RegExp(`(?:^|; )${cookieName}=([^;]+)`));
    const fromCookie = cookieMatch ? decodeURIComponent(cookieMatch[1]) : "";
    const fromStorage = window.localStorage.getItem(storageKey);
    const existing = fromStorage || fromCookie;

    if (existing) {
      window.localStorage.setItem(storageKey, existing);
      document.cookie = `${cookieName}=${encodeURIComponent(existing)}; max-age=${60 * 60 * 24 * 400}; path=/; SameSite=Lax`;
      return existing;
    }

    const visitorId = window.crypto && window.crypto.randomUUID ? window.crypto.randomUUID() : `visitor-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    window.localStorage.setItem(storageKey, visitorId);
    document.cookie = `${cookieName}=${encodeURIComponent(visitorId)}; max-age=${60 * 60 * 24 * 400}; path=/; SameSite=Lax`;
    return visitorId;
  }

  async function trackVisitor() {
    try {
      const visitorId = getOrCreateVisitorId();
      await fetch("/api/track", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          visitorId,
          page: window.location.pathname || "/",
          referrer: document.referrer || null
        })
      });
    } catch (error) {
      console.warn("Visitor tracking unavailable.", error);
    }
  }

  function resizeCanvas() {
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    breakupCanvas.width = Math.floor(window.innerWidth * scale);
    breakupCanvas.height = Math.floor(window.innerHeight * scale);
    breakupCanvas.style.width = `${window.innerWidth}px`;
    breakupCanvas.style.height = `${window.innerHeight}px`;
  }

  function buildFragments(snapshot, rect) {
    const sourceWidth = snapshot.width;
    const sourceHeight = snapshot.height;
    const drawScaleX = rect.width / sourceWidth;
    const drawScaleY = rect.height / sourceHeight;
    const fragments = [];
    const brickHeight = window.innerWidth < 640 ? 56 : 84;
    const brickWidth = window.innerWidth < 640 ? 118 : 184;
    const halfBrick = Math.floor(brickWidth * 0.5);
    const holeCenterX = sourceWidth * (0.42 + (Math.random() * 0.16));
    const holeCenterY = sourceHeight * (0.42 + (Math.random() * 0.12));
    const candidates = [];

    for (let row = 0, y = 0; y < sourceHeight; row += 1, y += brickHeight) {
      const rowOffset = row % 2 === 0 ? 0 : -halfBrick;

      for (let x = rowOffset; x < sourceWidth; x += brickWidth) {
        const startX = Math.max(0, x);
        const endX = Math.min(sourceWidth, x + brickWidth);
        const width = endX - startX;
        const height = Math.min(brickHeight, sourceHeight - y);

        if (width <= 0 || height <= 0) {
          continue;
        }

        const worldX = rect.left + (startX * drawScaleX);
        const worldY = rect.top + (y * drawScaleY);
        const centerX = worldX + (width * drawScaleX * 0.5);
        const centerY = worldY + (height * drawScaleY * 0.5);
        const distToHole = Math.hypot((startX + (width * 0.5)) - holeCenterX, (y + (height * 0.5)) - holeCenterY);
        const horizontalBias = ((centerX - (rect.left + (rect.width * 0.5))) / Math.max(rect.width, 1));
        const tipDirection = horizontalBias === 0 ? (Math.random() > 0.5 ? 1 : -1) : Math.sign(horizontalBias);

        candidates.push({
          sx: startX,
          sy: y,
          sw: width,
          sh: height,
          x: centerX,
          y: centerY,
          w: Math.max(1, width * drawScaleX),
          h: Math.max(1, height * drawScaleY),
          distToHole,
          tipDirection,
          rowIndex: row
        });
      }
    }

    candidates.sort(function (left, right) {
      return left.distToHole - right.distToHole;
    });

    const seedBricks = candidates.slice(0, 2);
    const tricklePool = candidates.slice(2);
    const trickleCount = Math.min(14, tricklePool.length);
    const trickleBricks = [];

    for (let index = 0; index < trickleCount; index += 1) {
      const pickIndex = Math.floor(Math.random() * tricklePool.length);
      trickleBricks.push(tricklePool.splice(pickIndex, 1)[0]);
    }

    const seedSet = new Set(seedBricks);
    const trickleSet = new Set(trickleBricks);

    for (const fragment of candidates) {
      const nearHole = fragment.distToHole / Math.max(sourceWidth, sourceHeight);
      let delay;

      if (seedSet.has(fragment)) {
        delay = Math.random() * 120;
      } else if (trickleSet.has(fragment)) {
        delay = 180 + Math.random() * 360;
      } else {
        delay = 420 + Math.random() * 620 - Math.min(160, nearHole * 240);
      }

      fragments.push({
        sx: fragment.sx,
        sy: fragment.sy,
        sw: fragment.sw,
        sh: fragment.sh,
        x: fragment.x,
        y: fragment.y,
        w: fragment.w,
        h: fragment.h,
        vx: (fragment.tipDirection * (40 + Math.random() * 120)) + ((Math.random() - 0.5) * 90),
        vy: Math.random() * 40,
        gravity: 1180 + Math.random() * 720,
        angularVelocity: fragment.tipDirection * (55 + Math.random() * 140),
        rotation: (Math.random() - 0.5) * 4,
        delay: Math.max(0, delay),
        driftSeed: Math.random() * Math.PI * 2,
        rowIndex: fragment.rowIndex,
        scaleKick: 1 + Math.random() * 0.06,
        dustWeight: 0.18 + Math.random() * 0.4
      });
    }

    for (let index = fragments.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      const current = fragments[index];
      fragments[index] = fragments[swapIndex];
      fragments[swapIndex] = current;
    }

    return fragments;
  }

  function animateBreakup(snapshot, rect) {
    resizeCanvas();
    const ctx = breakupCanvas.getContext("2d");
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    const fragments = buildFragments(snapshot, rect);
    const start = performance.now();
    const duration = 2050;

    function frame(now) {
      const elapsed = now - start;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, breakupCanvas.width, breakupCanvas.height);
      ctx.scale(scale, scale);

      for (const fragment of fragments) {
        const local = Math.max(0, elapsed - fragment.delay);
        const time = local / 1000;
        const progress = Math.min(1, local / duration);
        const tipEase = Math.min(1, progress / 0.22);
        const swayX = Math.sin((time * 6.2) + fragment.driftSeed) * 6;
        const swayY = Math.cos((time * 4.4) + fragment.driftSeed) * 2;
        const px = fragment.x + (fragment.vx * time) + swayX;
        const py = fragment.y + (fragment.vy * time) + (0.5 * fragment.gravity * time * time) + swayY;
        const rotation = fragment.rotation + (fragment.angularVelocity * time * (0.38 + (tipEase * 0.62)));
        const scaleOut = fragment.scaleKick - (progress * 0.04);
        const alpha = py - (fragment.h * 0.5) > window.innerHeight + 120 ? 0 : 1;

        if (alpha <= 0.02) {
          continue;
        }

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(px, py);
        ctx.rotate(rotation * (Math.PI / 180));
        ctx.scale(scaleOut, scaleOut);
        ctx.drawImage(
          snapshot,
          fragment.sx,
          fragment.sy,
          fragment.sw,
          fragment.sh,
          -fragment.w * 0.5,
          -fragment.h * 0.5,
          fragment.w,
          fragment.h
        );
        ctx.strokeStyle = "rgba(18, 18, 18, 0.22)";
        ctx.lineWidth = 1;
        ctx.strokeRect(-fragment.w * 0.5, -fragment.h * 0.5, fragment.w, fragment.h);
        ctx.restore();
      }

      const dustProgress = Math.max(0, 1 - (elapsed / 820));
      if (dustProgress > 0) {
        ctx.save();
        ctx.globalAlpha = dustProgress * 0.12;
        ctx.fillStyle = "#e7e1d6";
        ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
        ctx.restore();
      }

      if (elapsed < duration + 600) {
        requestAnimationFrame(frame);
      } else {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, breakupCanvas.width, breakupCanvas.height);
      }
    }

    requestAnimationFrame(frame);
  }

  async function triggerCollapse() {
    document.body.classList.add("breaking");
    sessionChip.textContent = "Session: visual failure";
    modeChip.textContent = "Mode: renderer collapse";
    setStatus(integrity, "fragmenting", "danger");
    setStatus(analyzer, "lost sync", "danger");
    setStatus(containment, "irrelevant", "danger");
    appendLine("ALERT", "REND", "Frame sync lost. Pixel field expanding beyond console bounds.");
    appendLine("ALERT", "CTRL", "Interface integrity collapsed. Source no longer trustworthy.");

    const rect = shell.getBoundingClientRect();
    let snapshot = null;

    if (window.html2canvas) {
      try {
        snapshot = await window.html2canvas(shell, {
          backgroundColor: null,
          scale: window.innerWidth < 640 ? 1 : 1.4,
          useCORS: true,
          logging: false
        });
      } catch (error) {
        console.warn("html2canvas capture failed, using fallback reveal.", error);
      }
    }

    shell.classList.add("is-hidden");

    if (snapshot) {
      animateBreakup(snapshot, rect);
    }

    window.setTimeout(function () {
      document.body.classList.add("reveal");
    }, snapshot ? 1260 : 320);
  }

  function runStream() {
    let cycle = 0;
    let delay = 235;

    function step() {
      cycle += 1;
      const subsystem = randomFrom(subsystems);
      const templatePool = cycle > 12 ? logTemplates.concat(chaosTemplates) : logTemplates;
      const burstCount = cycle > 20 ? 4 : cycle > 14 ? 3 : cycle > 4 ? 2 : 2;

      for (let index = 0; index < burstCount; index += 1) {
        const template = randomFrom(templatePool);
        appendLine(template.level, subsystem, replaceTokens(template.message));
      }

      if (cycle % 2 === 0) {
        const trace = randomFrom(traceTemplates);
        renderTrace(trace.title, trace.body);
      }

      if (cycle === 5) {
        sessionChip.textContent = "Session: anomaly observed";
      }

      if (cycle === 7) {
        setShake("shake-pre");
        appendLine("WARN", "MOTN", "Subtle frame vibration detected in the housing.");
      }

      if (cycle === 11) {
        setShake("shake-soft");
        appendLine("WARN", "MOTN", "Housing vibration detected. Dampeners compensating.");
      }

      if (cycle === 13) {
        sessionChip.textContent = "Session: incident escalated";
        incidentBanner.classList.add("active");
        appendLine("ALERT", "CTRL", "Local containment raised after sustained signature drift across three sweeps.");
      }

      if (cycle === 17) {
        setShake("shake-mid");
      }

      if (cycle === 18) {
        document.body.classList.add("chaos");
        appendLine("ALERT", "CTRL", "Event velocity exceeded safe visualization threshold. Console degrading gracefully.");
      }

      if (cycle === 22) {
        setShake("shake-hard");
        appendLine("ALERT", "REND", "Viewport tearing detected across UI layers.");
      }

      if (cycle === 24) {
        appendLine("ALERT", "REND", "Pixel lattice decoupling. Structural fidelity dropping fast.");
      }

      updateTelemetry(cycle);

      if (cycle > 26) {
        triggerCollapse();
        return;
      }

      delay = Math.max(62, delay - 7);
      window.setTimeout(step, delay);
    }

    window.setTimeout(step, delay);
  }

  renderNotes();
  renderTrace("Startup", "Stream initialized with live packet analysis and incident journaling.");
  seedBootLog();
  tickUptime();
  trackVisitor();
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);
  window.setInterval(tickUptime, 1000);
  runStream();
})();
