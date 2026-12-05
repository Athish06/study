/* ==========================================================================
   Looseleaf 3-Level Notebook Controller & Segmentation Simulator
   ========================================================================== */

(function () {
  "use strict";

  // ── 1. Deterministic Seeded PRNG + Hand-Drawn SVG Ink Border Generator ──
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function buildSketchPath(w, h, seed) {
    const rng = mulberry32(seed);
    const pad = 2.0;
    const x1 = pad, y1 = pad, x2 = Math.max(pad + 4, w - pad), y2 = Math.max(pad + 4, h - pad);
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    const amp = Math.min(1.8, Math.max(0.7, Math.min(w, h) * 0.01));
    const j = (limit) => (rng() - 0.5) * limit;

    const pass1 = [
      `M ${(x1 + j(0.8)).toFixed(1)} ${(y1 + j(0.8)).toFixed(1)}`,
      `Q ${(mx + j(2.2)).toFixed(1)} ${(y1 + j(amp)).toFixed(1)} ${(x2 + j(0.8)).toFixed(1)} ${(y1 + j(0.8)).toFixed(1)}`,
      `Q ${(x2 + j(amp)).toFixed(1)} ${(my + j(2.2)).toFixed(1)} ${(x2 + j(0.8)).toFixed(1)} ${(y2 + j(0.8)).toFixed(1)}`,
      `Q ${(mx + j(2.2)).toFixed(1)} ${(y2 + j(amp)).toFixed(1)} ${(x1 + j(0.8)).toFixed(1)} ${(y2 + j(0.8)).toFixed(1)}`,
      `Q ${(x1 + j(amp)).toFixed(1)} ${(my + j(2.2)).toFixed(1)} ${(x1 + j(0.8)).toFixed(1)} ${(y1 + j(0.8)).toFixed(1)}`,
    ].join(" ");

    const pass2 = [
      `M ${(x1 + 0.5 + j(0.9)).toFixed(1)} ${(y1 + 0.8 + j(0.8)).toFixed(1)}`,
      `L ${(x2 - 0.8 + j(0.9)).toFixed(1)} ${(y1 + 0.5 + j(0.8)).toFixed(1)}`,
      `L ${(x2 - 0.4 + j(0.9)).toFixed(1)} ${(y2 - 0.8 + j(0.8)).toFixed(1)}`,
      `L ${(x1 + 0.8 + j(0.9)).toFixed(1)} ${(y2 - 0.4 + j(0.8)).toFixed(1)}`,
      `Z`,
    ].join(" ");

    return { pass1, pass2 };
  }

  function renderSketchBorders() {
    const els = document.querySelectorAll(".ll-sketch");
    els.forEach((el, idx) => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      if (w < 10 || h < 10) return;

      let svg = el.querySelector(":scope > svg.ll-ink-border");
      if (!svg) {
        svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.classList.add("ll-ink-border");
        svg.setAttribute("aria-hidden", "true");
        el.prepend(svg);
      }

      const seed = parseInt(el.getAttribute("data-seed") || String(500 + idx), 10);
      const { pass1, pass2 } = buildSketchPath(w, h, seed);
      svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
      svg.innerHTML =
        `<path d="${pass1}" />` +
        `<path d="${pass2}" style="stroke-width:1.05; opacity:0.42;" />`;
    });
  }

  // ── 2. 3-Level Drill-Down Navigation (Projects -> Project Logics -> Module) ──
  function setView(viewName) {
    const map = {
      projects: document.getElementById("view-projects"),
      "whatsapp-crm": document.getElementById("view-whatsapp-crm"),
      segmentation: document.getElementById("view-segmentation"),
      offers: document.getElementById("view-offers"),
      scheduling: document.getElementById("view-scheduling"),
      "db-storage": document.getElementById("view-db-storage"),
    };

    const titles = {
      segmentation: "Customer Segmentation",
      offers: "Offer Matching & Smart Upselling",
      scheduling: "Scheduler, Retry & Queue Recovery",
      "db-storage": "Database & Storage",
    };

    Object.entries(map).forEach(([k, el]) => {
      if (el) el.hidden = k !== viewName;
    });

    const crumbs = document.getElementById("breadcrumbs");
    if (crumbs) {
      if (viewName === "projects") {
        crumbs.innerHTML = `<span class="ll-crumb-current">Projects</span>`;
      } else if (viewName === "whatsapp-crm") {
        crumbs.innerHTML =
          `<button type="button" class="ll-crumb-btn" data-nav="projects">Projects</button>` +
          `<span>/</span>` +
          `<span class="ll-crumb-current">WhatsApp CRM</span>`;
      } else {
        crumbs.innerHTML =
          `<button type="button" class="ll-crumb-btn" data-nav="projects">Projects</button>` +
          `<span>/</span>` +
          `<button type="button" class="ll-crumb-btn" data-nav="whatsapp-crm">WhatsApp CRM</button>` +
          `<span>/</span>` +
          `<span class="ll-crumb-current">${titles[viewName] || "Module"}</span>`;
      }
      crumbs.querySelectorAll("[data-nav]").forEach((btn) => {
        btn.addEventListener("click", () => setView(btn.getAttribute("data-nav")));
      });
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
    requestAnimationFrame(() => {
      renderSketchBorders();
      renderAllErDiagrams();
    });
  }

  function initNavigation() {
    document.querySelectorAll("[data-open-project]").forEach((btn) => {
      btn.addEventListener("click", () => setView(btn.getAttribute("data-open-project")));
    });
    document.querySelectorAll("[data-open-module]").forEach((btn) => {
      btn.addEventListener("click", () => setView(btn.getAttribute("data-open-module")));
    });
    document.querySelectorAll("[data-nav]").forEach((btn) => {
      btn.addEventListener("click", () => setView(btn.getAttribute("data-nav")));
    });
  }

  // ── 3. Theme Marker Ink Controls ──
  function initThemeControls() {
    const root = document.documentElement;
    const swatches = document.querySelectorAll("[data-marker-pick]");
    swatches.forEach((btn) => {
      btn.addEventListener("click", () => {
        const marker = btn.getAttribute("data-marker-pick");
        root.setAttribute("data-marker", marker);
        swatches.forEach((s) => s.classList.toggle("active", s === btn));
        renderSketchBorders();
      });
    });
  }

  // ── 4. 3-Section Tabs & Ruled Accordions (Logic 01 & Logic 02) ──
  function bindTabGroup(attrName, secMap, labelEl) {
    const tabBtns = document.querySelectorAll(`[${attrName}]`);
    tabBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.getAttribute(attrName);
        tabBtns.forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
        Object.entries(secMap).forEach(([k, info]) => {
          if (info.el) info.el.hidden = k !== target;
        });
        if (labelEl && secMap[target]) labelEl.textContent = secMap[target].title;
        requestAnimationFrame(() => {
          renderSketchBorders();
          renderAllErDiagrams();
        });
      });
    });
  }

  function initSectionsAndAccordions() {
    bindTabGroup(
      "data-seg-tab",
      {
        dictionary: { el: document.getElementById("sec-dictionary"), title: "1. Term Dictionary" },
        "old-rfmb": { el: document.getElementById("sec-old-rfmb"), title: "2. Rigid RFM+B (Old Logic)" },
        adaptive: { el: document.getElementById("sec-adaptive"), title: "3. Adaptive Logic (New Logic)" },
      },
      document.getElementById("active-sec-label")
    );

    bindTabGroup(
      "data-offer-tab",
      {
        dictionary: { el: document.getElementById("offer-sec-dictionary"), title: "1. Term Dictionary" },
        "old-waterfall": { el: document.getElementById("offer-sec-old-waterfall"), title: "2. 6-Layer Waterfall (Old Logic)" },
        "new-engine": { el: document.getElementById("offer-sec-new-engine"), title: "3. 3-Stage Scored Engine (New Logic)" },
      },
      document.getElementById("offer-active-sec-label")
    );

    bindTabGroup(
      "data-sched-tab",
      {
        dictionary: { el: document.getElementById("sched-sec-dictionary"), title: "1. Term Dictionary" },
        old: { el: document.getElementById("sched-sec-old"), title: "2. Mirror Queue (Old Logic)" },
        new: { el: document.getElementById("sched-sec-new"), title: "3. 6-State Engine (New Logic)" },
        examples: { el: document.getElementById("sched-sec-examples"), title: "4. Example Cases (10 Hard Tests)" },
      },
      document.getElementById("sched-active-sec-label")
    );

    bindTabGroup(
      "data-db-tab",
      {
        architecture: { el: document.getElementById("db-sec-architecture"), title: "1. Entity Diagram & Collections" },
        samples: { el: document.getElementById("db-sec-samples"), title: "2. Sample Docs & Indexes" },
        relations: { el: document.getElementById("db-sec-relations"), title: "3. Links & Logic Usage" },
        storage: { el: document.getElementById("db-sec-storage"), title: "4. Backblaze B2 Storage" },
      },
      document.getElementById("db-active-sec-label")
    );

    document.querySelectorAll(".ll-acc-trigger").forEach((trigger) => {
      trigger.addEventListener("click", () => {
        const item = trigger.closest(".ll-acc-item");
        if (!item) return;
        const isOpen = item.getAttribute("data-open") === "true";
        item.setAttribute("data-open", String(!isOpen));
        requestAnimationFrame(renderSketchBorders);
      });
    });
  }

  // ── 5. Math Helpers (Matching Old Rigid vs. New Adaptive Engines) ──
  function median(arr) {
    if (!arr.length) return 0;
    const s = [...arr].sort((a, b) => a - b);
    const mid = Math.floor(s.length / 2);
    return s.length % 2 === 1 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
  }

  function quantile(arr, q) {
    if (!arr.length) return 0;
    const s = [...arr].sort((a, b) => a - b);
    const pos = (s.length - 1) * q;
    const lo = Math.floor(pos);
    const hi = Math.ceil(pos);
    if (lo === hi) return s[lo];
    return s[lo] + (s[hi] - s[lo]) * (pos - lo);
  }

  function averageRanks(values) {
    const n = values.length;
    const indexed = values.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
    const ranks = new Array(n).fill(1);
    let i = 0;
    while (i < n) {
      let j = i;
      while (j + 1 < n && indexed[j + 1].v === indexed[i].v) j++;
      const avgRank = (i + 1 + (j + 1)) / 2;
      for (let k = i; k <= j; k++) ranks[indexed[k].i] = avgRank;
      i = j + 1;
    }
    return ranks;
  }

  function percentileRanks(values, higherIsBetter) {
    const n = values.length;
    if (n === 0) return [];
    const uniq = new Set(values);
    if (uniq.size <= 1) return values.map(() => 0.5);
    const ranks = averageRanks(values);
    if (higherIsBetter) {
      return ranks.map((r) => Math.min(1, Math.max(1 / n, r / n)));
    }
    return ranks.map((r) => Math.min(1, Math.max(1 / n, 1 - (r - 1) / n)));
  }

  function runOldLogic(customers) {
    const oldBulk = customers.map((c) => c.units / Math.max(1, c.rows));
    const avgBulk = oldBulk.reduce((a, b) => a + b, 0) / oldBulk.length;

    const pR = percentileRanks(customers.map((c) => c.recency), false);
    const pF = percentileRanks(customers.map((c) => c.visits), true);
    const pM = percentileRanks(customers.map((c) => c.spend), true);

    return {
      avgBulk,
      rows: customers.map((c, idx) => {
        const rScore = Math.min(5, Math.max(1, Math.floor(pR[idx] * 5 + 1e-9)));
        const fScore = Math.min(5, Math.max(1, Math.floor(pF[idx] * 5 + 1e-9)));
        const mScore = Math.min(5, Math.max(1, Math.floor(pM[idx] * 5 + 1e-9)));
        const total = rScore + fScore + mScore;
        const bVal = oldBulk[idx];

        let seg = "Occasional";
        if (total >= 12 && (mScore >= 4 || fScore === 5)) {
          seg = "VIP Champions";
        } else if (rScore === 1 && total > 4) {
          seg = "At-Risk";
        } else if (total >= 5 && total <= 11 && bVal > avgBulk) {
          seg = "Potential (Bulk)";
        } else if (total >= 5 && fScore >= 3 && fScore >= mScore) {
          seg = "Loyal (Frequent)";
        }

        return { rScore, fScore, mScore, total, oldBulk: bVal, seg };
      }),
    };
  }

  function runNewLogic(customers, uploadCycle) {
    const bulkiness = customers.map((c) => c.units / Math.max(1, c.visits));
    const pR = percentileRanks(customers.map((c) => c.recency), false);
    const pF = percentileRanks(customers.map((c) => c.visits), true);
    const pM = percentileRanks(customers.map((c) => c.spend), true);
    const pB = percentileRanks(bulkiness, true);
    const valScores = customers.map((_, i) => (pR[i] + pF[i] + pM[i]) / 3);

    const p80Val = quantile(valScores, 0.8);
    const p25Val = quantile(valScores, 0.25);
    const recs = customers.map((c) => c.recency);
    const medRec = median(recs);
    const madRec = median(recs.map((r) => Math.abs(r - medRec)));
    const sigmaMad = 1.4826 * madRec;

    const allGaps = customers.filter((c) => c.gap && c.gap > 0).map((c) => c.gap);
    const gStore = allGaps.length ? median(allGaps) : 0;

    let baseChurn = Math.max(2 * medRec, medRec + 1.5 * sigmaMad, gStore > 0 ? 2 * gStore : 0);
    if (baseChurn < 2.0) {
      baseChurn = Math.max(baseChurn, uploadCycle === "weekly" ? 7 : 30);
    }

    const eps = 1e-9;
    return {
      baseChurn,
      p80Val,
      rows: customers.map((c, i) => {
        const custThresh = c.gap && c.gap > 0 ? Math.max(baseChurn, 1.5 * c.gap) : baseChurn;
        const isChurning = c.recency > custThresh;
        const histVal = 0.5 * (pF[i] + pM[i]);

        let seg = "Occasional";
        if (valScores[i] >= p80Val - eps && Math.max(pM[i], pF[i]) >= 0.6 - eps && !isChurning && c.visits >= 2) {
          seg = "VIP Champions";
        } else if (
          isChurning &&
          (c.prevHigh || (c.visits >= 2 && (Math.max(pF[i], pM[i]) >= 0.5 - eps || histVal >= 0.4 - eps)) || pM[i] >= 0.6 - eps)
        ) {
          seg = "At-Risk";
        } else if (pB[i] >= 0.75 - eps && pB[i] >= pF[i] - eps && valScores[i] >= p25Val - eps && !isChurning && bulkiness[i] > 0) {
          seg = "Potential (Bulk)";
        } else if ((pF[i] >= 0.6 - eps || pM[i] >= 0.6 - eps) && !isChurning && (c.visits >= 2 || pM[i] >= 0.8 - eps)) {
          seg = "Loyal (Frequent)";
        }

        return { val: valScores[i], bulkiness: bulkiness[i], pB: pB[i], custThresh, isChurning, seg };
      }),
    };
  }

  // ── 6. Simulator Presets & UI Rendering ──
  const BASE_KAVERI = [
    { name: "Asha (Weekly Regular)", recency: 2, visits: 10, rows: 10, spend: 8000, units: 30, gap: 7, prevHigh: true },
    { name: "Vikram (TV Single Buy Today)", recency: 0, visits: 1, rows: 1, spend: 25000, units: 1, gap: null, prevHigh: false },
    { name: "Kiran (2 Bulk Trips, 10 Rows)", recency: 5, visits: 2, rows: 10, spend: 4000, units: 100, gap: 20, prevHigh: true },
    { name: "Meera (Bi-Weekly Regular)", recency: 7, visits: 6, rows: 6, spend: 6000, units: 12, gap: 14, prevHigh: true },
    { name: "Rohan (1 Small Snack Visit)", recency: 9, visits: 1, rows: 1, spend: 200, units: 2, gap: null, prevHigh: false },
  ];

  function getPresetData(key) {
    if (key === "kaveri") {
      return {
        cycle: "monthly",
        note: "Baseline Kaveri Mart: Watch Vikram (₹25,000 today) get trapped in Occasional by the Old Logic, while the New Logic rescues him into Loyal (Frequent) and keeps Kiran's true 50.0/visit bulkiness.",
        customers: BASE_KAVERI,
      };
    }
    if (key === "diwali") {
      const holiday = Array.from({ length: 50 }, (_, idx) => ({
        name: `Diwali Buyer ${idx + 1}`,
        recency: (idx % 2) + 1,
        visits: 1,
        rows: 1,
        spend: 7000,
        units: 25,
        gap: null,
        prevHigh: false,
      }));
      const meeraOlder = BASE_KAVERI.map((c) => (c.name.startsWith("Meera") ? { ...c, recency: 9 } : c));
      return {
        cycle: "monthly",
        note: "Diwali Rush (+50 one-time holiday shoppers from the past 1–2 days): Old Logic pushes steady Meera (9 days ago) into <span class=\"ll-nowrap\">Recency = 1 &rarr;</span> false At-Risk! New Logic keeps Meera safely active (9d &le; 28.0d overdue window).",
        customers: [...meeraOlder, ...holiday],
        showOnlyFirst: 6,
        extraLabel: "Showing 5 core customers + 1 of 50 Diwali Buyers",
      };
    }
    if (key === "whale") {
      return {
        cycle: "monthly",
        note: "1 Contractor buys 5,000 bolts: Old Shop Average jumps from 3.6 to 836 units, knocking Kiran (10.0) out of Potential (Bulk). New Logic Q3 (Top 25%) protects normal bulk buyers.",
        customers: [
          ...BASE_KAVERI,
          { name: "Steel Contractor (5,000-Unit Whale)", recency: 6, visits: 1, rows: 1, spend: 90000, units: 5000, gap: null, prevHigh: false },
        ],
      };
    }
    return {
      cycle: "weekly",
      note: "Small Cold-Start Shop (8 weekend buyers all within 1–3 days, 6 with 1 visit): Old 5-bucket slicing breaks on 75% tied 1-visit scores and marks 2-day buyers At-Risk. New Logic applies the 7-day weekly floor <span class=\"ll-nowrap\">&rarr; 0</span> false At-Risk.",
      customers: [
        { name: "Dev (2 Visits)", recency: 1, visits: 2, rows: 2, spend: 1800, units: 6, gap: 5, prevHigh: false },
        { name: "Nisha (2 Visits)", recency: 1, visits: 2, rows: 2, spend: 1400, units: 4, gap: 6, prevHigh: false },
        { name: "Walk-in 1", recency: 1, visits: 1, rows: 1, spend: 250, units: 1, gap: null, prevHigh: false },
        { name: "Walk-in 2", recency: 1, visits: 1, rows: 1, spend: 300, units: 2, gap: null, prevHigh: false },
        { name: "Walk-in 3", recency: 2, visits: 1, rows: 1, spend: 220, units: 1, gap: null, prevHigh: false },
        { name: "Walk-in 4", recency: 2, visits: 1, rows: 1, spend: 400, units: 5, gap: null, prevHigh: false },
        { name: "Walk-in 5", recency: 3, visits: 1, rows: 1, spend: 180, units: 1, gap: null, prevHigh: false },
        { name: "Walk-in 6", recency: 3, visits: 1, rows: 1, spend: 550, units: 8, gap: null, prevHigh: false },
      ],
    };
  }

  function badgeClass(seg) {
    if (seg === "VIP Champions" || seg === "Loyal (Frequent)") return "ll-badge ll-badge-marker";
    if (seg === "At-Risk") return "ll-badge ll-badge-danger";
    if (seg === "Potential (Bulk)") return "ll-badge ll-badge-amber";
    return "ll-badge";
  }

  function renderSimulation(presetKey) {
    const preset = getPresetData(presetKey);
    const oldRes = runOldLogic(preset.customers);
    const newRes = runNewLogic(preset.customers, preset.cycle);

    const summaryEl = document.getElementById("sim-summary");
    if (summaryEl) {
      summaryEl.innerHTML =
        `<p class="ll-alert-title">Scenario Diagnostics (${preset.customers.length} customers)</p>` +
        `<p style="margin:0 0 0.55rem; font-size:0.92rem; line-height:1.55;">${preset.note}</p>` +
        `<div class="ll-chip-row">` +
        `<span class="ll-stat-chip">Old Avg Bulkiness: <strong>${oldRes.avgBulk.toFixed(2)}</strong></span>` +
        `<span class="ll-stat-chip">New Overdue Window: <strong>${newRes.baseChurn.toFixed(1)} days</strong></span>` +
        (preset.extraLabel ? `<span class="ll-stat-chip">${preset.extraLabel}</span>` : "") +
        `</div>`;
    }

    const tbody = document.querySelector("#sim-table tbody");
    if (!tbody) return;
    const limit = preset.showOnlyFirst || preset.customers.length;
    tbody.innerHTML = preset.customers
      .slice(0, limit)
      .map((c, idx) => {
        const o = oldRes.rows[idx];
        const n = newRes.rows[idx];
        const changed = o.seg !== n.seg;
        return `<tr style="${changed ? "background:rgba(47,125,107,0.07);" : ""}">` +
          `<td data-label="Customer"><strong>${c.name}</strong></td>` +
          `<td data-label="Recency / Visits / Spend / Units" class="ll-mono">${c.recency}d / ${c.visits}v / ₹${c.spend.toLocaleString("en-IN")} / ${c.units}u</td>` +
          `<td data-label="Old Bulk &amp; Total" class="ll-mono">${o.oldBulk.toFixed(1)} u/row · <strong>${o.total}/15</strong></td>` +
          `<td data-label="Old Segment"><span class="${badgeClass(o.seg)}">${o.seg}</span></td>` +
          `<td data-label="New Value% &amp; Pace" class="ll-mono">${Math.round(n.val * 100)}% val · ${n.bulkiness.toFixed(1)} u/v · limit ${n.custThresh.toFixed(0)}d</td>` +
          `<td data-label="New Segment"><span class="${badgeClass(n.seg)}">${n.seg}</span></td>` +
          `</tr>`;
      })
      .join("");

    requestAnimationFrame(renderSketchBorders);
  }

  function initSimulator() {
    const btns = document.querySelectorAll("#sim-presets [data-preset]");
    btns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-preset");
        btns.forEach((b) => b.classList.toggle("ll-btn-active", b === btn));
        renderSimulation(key);
      });
    });
    renderSimulation("kaveri");
  }

  // ── 7. Logic 02 Simulator: Old 6-Layer Waterfall vs. New 3-Stage Engine ──
  const OFFER_SIM_DATA = {
    meera: {
      title: "Meera — At-Risk (Groceries 85%, bought Bread/Milk/Tea/Rice/Oil, Upsell ON)",
      summary:
        "<strong>Old Logic</strong> fills all 5 seats with Groceries Layer 1 staples (including expired Olive Oil) and pushes <strong>O6 Win-Back (50%)</strong> out of the list. <strong>New Engine</strong> drops expired O5, blocks VIP/Loyal Praise, puts O6 in <strong>Protected Seat #1 (4.55)</strong>, and enforces Max 2 Groceries.",
      rows: [
        {
          offer: "O6: We Miss You Win-Back! (At-Risk, 50%, 2d left)",
          oldRes: "SKIPPED (Layer 5 never reached)",
          oldBadge: "ll-badge-danger",
          gate: "PASS (Direct Segment)",
          breakdown: "3.80 Seg + 0.25 Disc + 0.50 Urgent = 4.55 [Protected]",
          newRes: "Seat #1 — Offer #1!",
          newBadge: "ll-badge-marker",
          highlight: true,
        },
        {
          offer: "O4: Basmati Rice Special (₹50 flat, Rank #4)",
          oldRes: "Matched Seat #4 (Layer 1)",
          oldBadge: "ll-badge",
          gate: "PASS (General)",
          breakdown: "2.20 Prod + 1.275 Aff + 0.50 MaxFlat = 3.975",
          newRes: "Seat #2 (Groceries 1/2)",
          newBadge: "ll-badge-marker",
        },
        {
          offer: "O3: Classic Tea Pack (15%, Rank #1)",
          oldRes: "Matched Seat #3 (Layer 1)",
          oldBadge: "ll-badge",
          gate: "PASS (General)",
          breakdown: "2.50 Prod + 1.275 Aff + 0.075 Disc = 3.850",
          newRes: "Seat #3 (Groceries 2/2)",
          newBadge: "ll-badge-marker",
        },
        {
          offer: "O2: Fresh Milk Saver (12%, Rank #2)",
          oldRes: "Matched Seat #2 (Layer 1)",
          oldBadge: "ll-badge",
          gate: "PASS (General)",
          breakdown: "2.40 Prod + 1.275 Aff + 0.060 Disc = 3.735",
          newRes: "Skipped (Max 2 Groceries Cap)",
          newBadge: "ll-badge-amber",
        },
        {
          offer: "O1: Morning Bread Deal (10%, Rank #3)",
          oldRes: "Matched Seat #1 (Layer 1)",
          oldBadge: "ll-badge",
          gate: "PASS (General)",
          breakdown: "2.30 Prod + 1.275 Aff + 0.050 Disc = 3.625",
          newRes: "Skipped (Max 2 Groceries Cap)",
          newBadge: "ll-badge-amber",
        },
        {
          offer: "O5: Expired Oil Promo (25%, expired 15d ago)",
          oldRes: "SENT AS SEAT #5! (No expiry check)",
          oldBadge: "ll-badge-danger",
          gate: "DROPPED (Gate 1A Expired)",
          breakdown: "—",
          newRes: "Blocked Safely",
          newBadge: "ll-badge",
          highlight: true,
        },
        {
          offer: "O8: Loyal Frequent Reward (Target: Loyal)",
          oldRes: "If space left, Layer 6 sent to At-Risk!",
          oldBadge: "ll-badge-danger",
          gate: "BLOCKED (Gate 1B At-Risk)",
          breakdown: "—",
          newRes: "Blocked (No False Praise)",
          newBadge: "ll-badge",
        },
        {
          offer: "O9: 4K Monitor Luxury (Electronics, unowned)",
          oldRes: "Ignored",
          oldBadge: "ll-badge",
          gate: "PASS to Stage 2",
          breakdown: "Signals 1..5B = 0.0 (At-Risk skips Track B)",
          newRes: "DROPPED (Gate 2 Zero Relevance)",
          newBadge: "ll-badge",
        },
      ],
    },
    asha: {
      title: "Asha — VIP Champions (Groc 70% / Elec 30%, Companion = 4K Monitor, Upsell ON)",
      summary:
        "<strong>Old Logic</strong> stops at Layer 6 because no tier exists above VIP (zero luxury upsells). <strong>New Engine</strong> unlocks <strong>Track B VIP Luxury (+1.10)</strong> + <strong>Basket-Lift Cross-Sell (+1.20)</strong> so Asha receives both her VIP Bundle and the 4K Monitor upgrade.",
      rows: [
        {
          offer: "O7: VIP Ultimate Bundle (40% off, VIP)",
          oldRes: "Matched late (Layer 5)",
          oldBadge: "ll-badge-marker",
          gate: "PASS (Direct VIP)",
          breakdown: "3.80 + 2.50 + 1.05 + 0.20 = 7.55 [Protected]",
          newRes: "Seat #1 (7.55) — Protected!",
          newBadge: "ll-badge-marker",
          highlight: true,
        },
        {
          offer: "O4: Basmati Rice Special (₹50 flat)",
          oldRes: "Matched Seat #2 (Layer 1)",
          oldBadge: "ll-badge",
          gate: "PASS (General)",
          breakdown: "2.20 Prod + 1.05 Aff + 0.50 = 3.75",
          newRes: "Seat #2 (3.75, Groceries 1/2)",
          newBadge: "ll-badge-marker",
        },
        {
          offer: "O1: Morning Bread Deal (10%)",
          oldRes: "Matched Seat #1 (Layer 1)",
          oldBadge: "ll-badge",
          gate: "PASS (General)",
          breakdown: "2.30 Prod + 1.05 Aff + 0.05 = 3.40",
          newRes: "Seat #3 (3.40, Groceries 2/2)",
          newBadge: "ll-badge-marker",
        },
        {
          offer: "O9: 4K Monitor Luxury (Electronics Top-5%)",
          oldRes: "MISSED (No tier above VIP in Layer 6)",
          oldBadge: "ll-badge-danger",
          gate: "PASS (General)",
          breakdown: "0.45 Aff + 1.20 Lift + 1.10 VIP Lux + 0.075 = 2.825 [Protected]",
          newRes: "Seat #4 (Protected VIP Upsell!)",
          newBadge: "ll-badge-marker",
          highlight: true,
        },
        {
          offer: "O5: Expired Oil Promo (expired 15d ago)",
          oldRes: "Risk of matching if owned",
          oldBadge: "ll-badge-danger",
          gate: "DROPPED (Gate 1A Expired)",
          breakdown: "—",
          newRes: "Blocked Safely",
          newBadge: "ll-badge",
        },
      ],
    },
    rohan: {
      title: "Rohan — Occasional (₹200 single snack visit, Value Score 0.233, Upsell ON)",
      summary:
        "<strong>Old Logic</strong> blindly climbed <code>Occasional &rarr; Loyal</code> and leaked storewide Loyal discounts to a ₹200 snack buyer. <strong>New Engine</strong> checks Track A Borderline Ascension (<code>Val 0.233 &lt; 0.28</code> and <code>max(R%,M%) = 20% &lt; 45%</code>) and blocks free-rider leakage!",
      rows: [
        {
          offer: "O8: Loyal Frequent Reward (10% off, Loyal)",
          oldRes: "LEAKED! (Blind Layer 6 Ladder)",
          oldBadge: "ll-badge-danger",
          gate: "BLOCKED (Gate 1B Track A Failed)",
          breakdown: "Val 0.233 < 0.28 · R% 20%, M% 20% < 45%",
          newRes: "Margin Protected!",
          newBadge: "ll-badge-marker",
          highlight: true,
        },
        {
          offer: "O7: VIP Ultimate Bundle (VIP)",
          oldRes: "Not reached",
          oldBadge: "ll-badge",
          gate: "BLOCKED (Gate 1B)",
          breakdown: "Wrong tier + no VIP ascension",
          newRes: "Blocked",
          newBadge: "ll-badge",
        },
        {
          offer: "O9: 4K Monitor Luxury (Electronics)",
          oldRes: "Ignored",
          oldBadge: "ll-badge",
          gate: "PASS to Stage 2",
          breakdown: "Signals 1..5B = 0.0 (no Electronics affinity)",
          newRes: "DROPPED (Zero Relevance)",
          newBadge: "ll-badge",
        },
      ],
    },
    vikram: {
      title: "Vikram — Combined Bundle Overlap Gate (Owns Espresso Beans + Milk; Companion = Burr Grinder)",
      summary:
        "Testing Gate 1C on <strong>General Combined Bundles</strong>: Old Logic had no overlap gate, pitching 4-item or 10-item combos after 1 coffee buy. New Engine enforces <strong>50% overlap (round_up(N/2))</strong> or the <strong>3-item Starter Exception</strong> (1 anchor + Basket-Lift Companion)!",
      rows: [
        {
          offer: "Bundle 1 (4 items): Cafe Starter Kit [Beans, Filter, Kettle, Mug]",
          oldRes: "MATCHED! (Only owned 1 of 4)",
          oldBadge: "ll-badge-danger",
          gate: "DROPPED (Gate 1C: Needs 2, owns 1; > 3 items)",
          breakdown: "Stopped at Stage 1",
          newRes: "Blocked (Prevents Stranger Spam)",
          newBadge: "ll-badge-danger",
          highlight: true,
        },
        {
          offer: "Bundle 2 (4 items): Morning Barista Pack [Beans, Grinder, Milk, Mug]",
          oldRes: "Matched",
          oldBadge: "ll-badge",
          gate: "PASS (Gate 1C: Owns 2 >= 2)",
          breakdown: "Owns Beans + Milk (50% of 4)",
          newRes: "Eligible & Scored!",
          newBadge: "ll-badge-marker",
        },
        {
          offer: "Bundle 3 (3 items): Espresso Upgrade Trio [Beans, Grinder, Oat Milk]",
          oldRes: "Matched blindly",
          oldBadge: "ll-badge",
          gate: "PASS (Gate 1C: 3-Item Starter Exception)",
          breakdown: "Owns 1 Anchor (Beans) + Bundle has Companion (Burr Grinder, Lift 7.50)",
          newRes: "Smart Starter Match!",
          newBadge: "ll-badge-marker",
          highlight: true,
        },
      ],
    },
  };

  function renderOfferSimulation(presetKey) {
    const data = OFFER_SIM_DATA[presetKey];
    if (!data) return;

    const sumEl = document.getElementById("offer-sim-summary");
    if (sumEl) {
      sumEl.innerHTML =
        `<p class="ll-alert-title">${data.title}</p>` +
        `<p style="margin:0; font-size:0.92rem; line-height:1.55;">${data.summary}</p>`;
    }

    const tbody = document.querySelector("#offer-sim-table tbody");
    if (!tbody) return;
    tbody.innerHTML = data.rows
      .map(
        (r) =>
          `<tr style="${r.highlight ? "background:rgba(47,125,107,0.07);" : ""}">` +
          `<td data-label="Offer / Bundle"><strong>${r.offer}</strong></td>` +
          `<td data-label="Old 6-Layer Result"><span class="ll-badge ${r.oldBadge}">${r.oldRes}</span></td>` +
          `<td data-label="New Stage 1 Gate" class="ll-mono">${r.gate}</td>` +
          `<td data-label="New Score Breakdown" class="ll-mono">${r.breakdown}</td>` +
          `<td data-label="New Final Status"><span class="ll-badge ${r.newBadge}">${r.newRes}</span></td>` +
          `</tr>`
      )
      .join("");

    requestAnimationFrame(renderSketchBorders);
  }

  function initOfferSimulator() {
    const btns = document.querySelectorAll("#offer-sim-presets [data-offer-preset]");
    btns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-offer-preset");
        btns.forEach((b) => b.classList.toggle("ll-btn-active", b === btn));
        renderOfferSimulation(key);
      });
    });
    renderOfferSimulation("meera");
  }

  // ── 8. Logic 03 Simulator: Scheduler, O(1) Cooldown & Crash Recovery ──
  const SCHED_SIM_DATA = {
    kaveri: {
      title: "1. Kaveri Mart 5-Customer Mixed Batch (MD5 Deterministic Tracks)",
      summary:
        "Old logic retried invalid numbers 3 times across 4+ mins and kept hitting Rate Limits. New Engine drops Kiran (<code>invalid_number</code>) immediately, puts Vikram's <code>rate_limit</code> into <code>O(1)</code> campaign cooldown (<code>+15s</code>) so Rohan stays shielded, and recovers cleanly.",
      axis: ["0s", "15s", "30s", "45s", "60s"],
      gantt: [
        { label: "M1 Asha (P1, bkt 45)", bars: [{ cls: "g-ok", left: 0, width: 18, text: "Sent T=0s" }] },
        { label: "M2 Kiran (P2, bkt 1)", bars: [{ cls: "g-hi", left: 4, width: 10, text: "Try 1" }, { cls: "g-err", left: 15, width: 32, text: "Instant DLQ" }] },
        { label: "M3 Vikram (P3, bkt 7)", bars: [{ cls: "g-hi", left: 8, width: 10, text: "RL1" }, { cls: "g-wait", left: 19, width: 20, text: "O(1) +15s" }, { cls: "g-ok", left: 40, width: 22, text: "Try 2 Sent" }] },
        { label: "M5 Meera (P1, bkt 2)", bars: [{ cls: "g-hi", left: 2, width: 10, text: "T1" }, { cls: "g-wait", left: 13, width: 20, text: "+15s" }, { cls: "g-hi", left: 34, width: 10, text: "T2" }, { cls: "g-wait", left: 45, width: 34, text: "+30s" }, { cls: "g-err", left: 80, width: 20, text: "T3 DLQ" }] },
      ],
      rows: [
        { item: "M1 Asha (Clean bkt 45)", oldRes: "Sent (slow 3.5-5s jitter)", action: "Single-step claim -> sent + provider_sid", state: "sent", badge: "ll-badge-marker", hi: true },
        { item: "M2 Kiran (Invalid bkt 1)", oldRes: "Wasted 3 x 120s retries!", action: "outcome = permanent -> bypass retries", state: "failed_permanently", badge: "ll-badge-danger", hi: true },
        { item: "M3 Vikram (Rate Limit bkt 7)", oldRes: "Polled pending items into error wall", action: "+15s retry_wait + O(1) campaign cooldown", state: "sent on Try 2", badge: "ll-badge-marker", hi: true },
        { item: "M5 Meera (Network Drop bkt 2)", oldRes: "Fixed 120s waits", action: "15s then 30s backoff -> DLQ after 3 tries", state: "failed_permanently (DLQ)", badge: "ll-badge-danger" },
      ],
    },
    paused: {
      title: "2. Paused Priority-1 Campaign (50 msgs) vs. Active Priority-3 Campaign (20 msgs)",
      summary:
        "Old poller fetched global top 8 sorted by Priority 1 first, skipping paused rows on every tick and blocking active shops at 0%. New Engine pre-filters active un-cooled campaigns first so paused campaigns use zero claim slots.",
      axis: ["0s", "7s", "14s", "21s", "28s"],
      gantt: [
        { label: "Camp A (Paused · P1)", bars: [{ cls: "g-idle", left: 0, width: 100, text: "Filtered out before claim (0 queries wasted)" }] },
        { label: "Camp B (Active · P3)", bars: [{ cls: "g-ok", left: 0, width: 32, text: "Msgs 1-8 Sent" }, { cls: "g-ok", left: 34, width: 32, text: "Msgs 9-16 Sent" }, { cls: "g-ok", left: 68, width: 32, text: "Done (Auto-Complete)" }] },
      ],
      rows: [
        { item: "Paused Camp A (50 VIP P1)", oldRes: "Grabbed 8/8 slots & skipped each tick", action: "Excluded in Step 4 active_cids query", state: "Untouched pending", badge: "ll-badge", hi: true },
        { item: "Active Camp B (20 Loyal P3)", oldRes: "Blocked at 0% by P1 rows", action: "Delivered 8/tick -> auto-completed", state: "completed", badge: "ll-badge-marker", hi: true },
      ],
    },
    crash: {
      title: "3. Server Power Cut / OOM Crash Mid-Send (>60s Orphan Lease Recovery)",
      summary:
        "Backend dies 2s after claiming M1 (<code>status = processing</code>, <code>attempt_count = 1</code>). Zero RAM loss because MongoDB holds state; 60s later <code>_recover_orphans()</code> unlocks M1 cleanly WITHOUT double-incrementing attempts!",
      axis: ["0s", "2s Crash", "40s Boot", "61s Sweep", "76s Retry 2"],
      gantt: [
        { label: "Message M1 Lease", bars: [{ cls: "g-hi", left: 0, width: 10, text: "lock(1)" }, { cls: "g-err", left: 11, width: 42, text: "dead/reboot (stuck processing)" }, { cls: "g-wait", left: 54, width: 22, text: "orphan -> att=1" }, { cls: "g-ok", left: 77, width: 23, text: "try 2 SENT!" }] },
      ],
      rows: [
        { item: "Stranded Processing Lock", oldRes: "Stuck in processing without unlock", action: "locked_at < now - 60s detected in Step 2", state: "Recovered automatically", badge: "ll-badge-marker", hi: true },
        { item: "Attempt Counter Integrity", oldRes: "N/A", action: "Reuses initial claim count (stays 1, not 2)", state: "attempt_count = 1", badge: "ll-badge-marker" },
        { item: "Crash After SID Written", oldRes: "Risked double sending text", action: "provider_sid guard skips API call on re-claim", state: "sent (0 duplicates)", badge: "ll-badge-marker", hi: true },
      ],
    },
    ratelimit: {
      title: "4. Hitting 200/Day Cap at #195 + Mid-Day Server Reboot",
      summary:
        "At 3 PM after 195 sends today, server restarts. <code>sync_daily_count_from_db()</code> restores 195/200 from MongoDB history. At #201, <code>rate_limit</code> sets <code>cooldown_until = Tomorrow 9 AM IST</code> in O(1), keeping #202..#500 safe in <code>pending</code>.",
      axis: ["3 PM Boot", "#196-200", "#201 Cap", "Overnight", "9 AM IST"],
      gantt: [
        { label: "Daily Quota & Cool", bars: [{ cls: "g-hi", left: 0, width: 20, text: "DB sync=195" }, { cls: "g-ok", left: 21, width: 18, text: "+5 (200)" }, { cls: "g-wait", left: 40, width: 38, text: "O(1) cooldown until 9AM" }, { cls: "g-ok", left: 79, width: 21, text: "Resumes!" }] },
      ],
      rows: [
        { item: "Daily Sent Counter", oldRes: "Wiped to 0 on reboot -> banned phone!", action: "Recounted today's IST sent rows in DB (195)", state: "195/200 preserved", badge: "ll-badge-marker", hi: true },
        { item: "Queued #202..#500", oldRes: "Slammed into wall 1 by 1 & corrupted", action: "Skipped via campaign cooldown_until in O(1)", state: "Clean pending until 9AM", badge: "ll-badge-marker", hi: true },
      ],
    },
  };

  function renderSchedSimulation(presetKey) {
    const data = SCHED_SIM_DATA[presetKey];
    if (!data) return;

    const sumEl = document.getElementById("sched-sim-summary");
    if (sumEl) {
      sumEl.innerHTML =
        `<p class="ll-alert-title">${data.title}</p>` +
        `<p style="margin:0; font-size:0.92rem; line-height:1.55;">${data.summary}</p>`;
    }

    const ganttHost = document.getElementById("sched-sim-gantt");
    if (ganttHost) {
      const axisHtml = data.axis.map((lbl) => `<span>${lbl}</span>`).join("");
      const rowsHtml = data.gantt
        .map((row) => {
          const barsHtml = row.bars
            .map((b) => `<div class="ll-gbar ${b.cls}" style="left:${b.left}%; width:${b.width}%;">${b.text}</div>`)
            .join("");
          return (
            `<div class="ll-gantt-row">` +
            `<div class="ll-gantt-label">${row.label}</div>` +
            `<div class="ll-gantt-track">${barsHtml}</div>` +
            `</div>`
          );
        })
        .join("");

      ganttHost.innerHTML =
        `<div class="ll-gantt ll-sketch" data-seed="590">` +
        `<div class="ll-gantt-axis">${axisHtml}</div>` +
        `<div class="ll-gantt-rows">${rowsHtml}</div>` +
        `</div>`;
    }

    const tbody = document.querySelector("#sched-sim-table tbody");
    if (tbody) {
      tbody.innerHTML = data.rows
        .map(
          (r) =>
            `<tr style="${r.hi ? "background:rgba(47,125,107,0.07);" : ""}">` +
            `<td data-label="Event / Queue Item"><strong>${r.item}</strong></td>` +
            `<td data-label="Old Scheduler Outcome"><span class="ll-badge ll-badge-danger">${r.oldRes}</span></td>` +
            `<td data-label="New 6-State Action" class="ll-mono">${r.action}</td>` +
            `<td data-label="Final Queue State"><span class="ll-badge ${r.badge}">${r.state}</span></td>` +
            `</tr>`
        )
        .join("");
    }

    requestAnimationFrame(renderSketchBorders);
  }

  function initSchedSimulator() {
    const btns = document.querySelectorAll("#sched-sim-presets [data-sched-preset]");
    btns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-sched-preset");
        btns.forEach((b) => b.classList.toggle("ll-btn-active", b === btn));
        renderSchedSimulation(key);
      });
    });
    renderSchedSimulation("kaveri");
  }

  // ── 9. Interactive dbdiagram-Style Visual Schema & SVG Connectors ──
  const SCHEMA_TABLES = {
    users: {
      tag: "Root",
      accent: false,
      groups: ["all", "tenant"],
      fields: [
        { name: "_id", type: "ObjectId", key: "PK" },
        { name: "email", type: "str", key: "UK" },
        { name: "full_name", type: "str" },
        { name: "email_verified", type: "bool" },
      ],
    },
    otps: {
      tag: "Auth",
      accent: false,
      groups: ["all", "tenant"],
      fields: [
        { name: "email", type: "str", key: "FK" },
        { name: "otp", type: "str" },
        { name: "purpose", type: "str" },
        { name: "expires_at", type: "iso" },
      ],
    },
    shops: {
      tag: "Tenant",
      accent: true,
      groups: ["all", "tenant", "insights"],
      fields: [
        { name: "id", type: "uuid", key: "PK" },
        { name: "user_id", type: "str", key: "FK" },
        { name: "shop_name", type: "str", key: "UK" },
        { name: "upload_cycle", type: "str" },
      ],
    },
    files: {
      tag: "CSV Meta",
      accent: false,
      groups: ["all", "tenant"],
      fields: [
        { name: "_id", type: "ObjectId", key: "PK" },
        { name: "user_id", type: "str", key: "FK" },
        { name: "shop_id", type: "uuid", key: "FK" },
        { name: "b2_file_id", type: "str", key: "FK" },
        { name: "content_hash", type: "sha256", key: "UK" },
        { name: "period_tag", type: "str" },
      ],
    },
    b2_bucket: {
      tag: "Cloud B2",
      accent: true,
      groups: ["all", "tenant"],
      fields: [
        { name: "b2_file_id", type: "str", key: "PK" },
        { name: "file_name", type: "path" },
        { name: "file_url", type: "url" },
        { name: "data_bytes", type: "csv <=100MB" },
      ],
    },
    customers: {
      tag: "Identity",
      accent: false,
      groups: ["all", "insights"],
      fields: [
        { name: "id", type: "uuid", key: "PK" },
        { name: "shop_id", type: "uuid", key: "FK" },
        { name: "file_id", type: "str", key: "FK" },
        { name: "customer_id", type: "str" },
        { name: "phone", type: "str", key: "UK" },
      ],
    },
    products: {
      tag: "Catalog",
      accent: false,
      groups: ["all", "insights"],
      fields: [
        { name: "product_id", type: "str", key: "PK" },
        { name: "shop_id", type: "uuid", key: "FK" },
        { name: "category", type: "str" },
        { name: "price_per_unit", type: "float" },
        { name: "is_premium", type: "bool" },
        { name: "is_bulk", type: "bool" },
      ],
    },
    transactions: {
      tag: "Events",
      accent: false,
      groups: ["all", "insights"],
      fields: [
        { name: "transaction_id", type: "uuid", key: "PK" },
        { name: "shop_id", type: "uuid", key: "FK" },
        { name: "customer_id", type: "str", key: "FK" },
        { name: "product_id", type: "str", key: "FK" },
        { name: "purchase_date", type: "dt" },
        { name: "purchase_qty", type: "int" },
        { name: "total_amount", type: "float" },
      ],
    },
    customer_insights: {
      tag: "Logic 01->02",
      accent: true,
      groups: ["all", "insights"],
      fields: [
        { name: "shop_id", type: "uuid", key: "FK" },
        { name: "customer_id", type: "str", key: "UK" },
        { name: "segment", type: "str" },
        { name: "composite_value_score", type: "float" },
        { name: "churn_threshold_days", type: "float" },
        { name: "category_affinity", type: "dict" },
        { name: "complementary_product", type: "str" },
      ],
    },
    offers: {
      tag: "Logic 02",
      accent: false,
      groups: ["all", "insights", "queue"],
      fields: [
        { name: "id", type: "uuid", key: "PK" },
        { name: "shop_id", type: "uuid", key: "FK" },
        { name: "product_ids", type: "arr", key: "FK" },
        { name: "target_segments", type: "arr" },
        { name: "offer_mode", type: "str" },
        { name: "valid_until", type: "date" },
      ],
    },
    templates: {
      tag: "Text",
      accent: false,
      groups: ["all", "queue"],
      fields: [
        { name: "id", type: "uuid", key: "PK" },
        { name: "user_id", type: "str", key: "FK" },
        { name: "shop_id", type: "uuid", key: "FK" },
        { name: "placeholders", type: "arr" },
      ],
    },
    campaigns: {
      tag: "Container",
      accent: false,
      groups: ["all", "queue"],
      fields: [
        { name: "_id", type: "uuid", key: "PK" },
        { name: "shop_id", type: "uuid", key: "FK" },
        { name: "file_id", type: "str", key: "FK" },
        { name: "status", type: "str" },
        { name: "cooldown_until", type: "dt" },
      ],
    },
    batches: {
      tag: "30s Slice",
      accent: false,
      groups: ["all", "queue"],
      fields: [
        { name: "id", type: "uuid", key: "PK" },
        { name: "campaign_id", type: "uuid", key: "FK" },
        { name: "shop_id", type: "uuid", key: "FK" },
        { name: "priority", type: "int" },
        { name: "status", type: "str" },
      ],
    },
    messages: {
      tag: "Queue + Log",
      accent: true,
      groups: ["all", "queue"],
      fields: [
        { name: "id", type: "uuid", key: "PK" },
        { name: "batch_id", type: "uuid", key: "FK" },
        { name: "campaign_id", type: "uuid", key: "FK" },
        { name: "customer_id", type: "uuid", key: "FK" },
        { name: "template_id", type: "uuid", key: "FK" },
        { name: "offer_id", type: "uuid", key: "FK" },
        { name: "status", type: "6-state" },
        { name: "next_attempt_at", type: "dt" },
        { name: "locked_at", type: "dt" },
        { name: "provider_sid", type: "str" },
      ],
    },
    system_health: {
      tag: "Heartbeat",
      accent: false,
      groups: ["all", "queue"],
      fields: [
        { name: "_id", type: "scheduler_worker", key: "PK" },
        { name: "status", type: "str" },
        { name: "last_tick_at", type: "dt" },
        { name: "queue_depth", type: "int" },
      ],
    },
  };

  const SCHEMA_EDGES = [
    ["users._id", "shops.user_id"],
    ["users.email", "otps.email"],
    ["users._id", "files.user_id"],
    ["shops.id", "files.shop_id"],
    ["files.b2_file_id", "b2_bucket.b2_file_id"],
    ["shops.id", "customers.shop_id"],
    ["files._id", "customers.file_id"],
    ["shops.id", "products.shop_id"],
    ["shops.id", "transactions.shop_id"],
    ["customers.customer_id", "transactions.customer_id"],
    ["products.product_id", "transactions.product_id"],
    ["shops.id", "customer_insights.shop_id"],
    ["customers.customer_id", "customer_insights.customer_id"],
    ["products.product_id", "offers.product_ids"],
    ["shops.id", "offers.shop_id"],
    ["users._id", "templates.user_id"],
    ["shops.id", "campaigns.shop_id"],
    ["files._id", "campaigns.file_id"],
    ["campaigns._id", "batches.campaign_id"],
    ["batches.id", "messages.batch_id"],
    ["campaigns._id", "messages.campaign_id"],
    ["customers.id", "messages.customer_id"],
    ["templates.id", "messages.template_id"],
    ["offers.id", "messages.offer_id"],
  ];

  const erInstances = [];
  let erFullFilter = "all";
  let erSelectedTable = null;

  function buildSchemaBoxHtml(tblName, edgeList) {
    const def = SCHEMA_TABLES[tblName];
    if (!def) return "";
    const rowsHtml = def.fields
      .map((f) => {
        const keyBadge = f.key
          ? `<span class="ll-skey ${f.key.toLowerCase()}">${f.key}</span>`
          : "";
        return (
          `<div class="ll-srow" data-field="${tblName}.${f.name}">` +
          `<span class="ll-sname">${f.name}</span>` +
          `<span class="ll-smeta">${keyBadge}<span>${f.type}</span></span>` +
          `</div>`
        );
      })
      .join("");

    const mobLinks = edgeList
      .filter(([a, b]) => a.startsWith(tblName + ".") || b.startsWith(tblName + "."))
      .map(([a, b]) => `<span class="ll-stat-chip">${a} &harr; ${b}</span>`)
      .join("");

    return (
      `<div class="ll-schema-box ${def.accent ? "box-accent" : ""}" data-table="${tblName}">` +
      `<div class="ll-shead"><span>${tblName}</span><span class="ll-shead-tag">${def.tag}</span></div>` +
      `<div class="ll-srows">${rowsHtml}</div>` +
      (mobLinks ? `<div class="ll-schema-mob-links">${mobLinks}</div>` : "") +
      `</div>`
    );
  }

  function renderSchemaBoard(containerId, columns, edges, twoCol) {
    const host = document.getElementById(containerId);
    if (!host) return;
    const colsHtml = columns
      .map(
        (colTables) =>
          `<div class="ll-schema-col">${colTables.map((t) => buildSchemaBoxHtml(t, edges)).join("")}</div>`
      )
      .join("");

    host.innerHTML =
      `<svg class="ll-er-svg" aria-hidden="true"></svg>` +
      `<div class="ll-schema-cols ${twoCol ? "ll-schema-cols-2" : ""}">${colsHtml}</div>`;

    erInstances.push({ host, edges, interactive: containerId === "er-full-canvas" });

    if (containerId === "er-full-canvas") {
      host.querySelectorAll(".ll-schema-box").forEach((box) => {
        box.addEventListener("click", () => {
          const tbl = box.getAttribute("data-table");
          erSelectedTable = erSelectedTable === tbl ? null : tbl;
          applyErFullSelection();
          drawConnectorsForInstance(host, edges, true);
        });
      });
    }
  }

  function applyErFullSelection() {
    const host = document.getElementById("er-full-canvas");
    const cap = document.getElementById("er-full-caption");
    if (!host) return;

    const connected = new Set();
    if (erSelectedTable) {
      connected.add(erSelectedTable);
      SCHEMA_EDGES.forEach(([a, b]) => {
        const ta = a.split(".")[0];
        const tb = b.split(".")[0];
        if (ta === erSelectedTable) connected.add(tb);
        if (tb === erSelectedTable) connected.add(ta);
      });
    }

    host.querySelectorAll(".ll-schema-box").forEach((box) => {
      const tbl = box.getAttribute("data-table");
      const def = SCHEMA_TABLES[tbl];
      const matchesFilter = erFullFilter === "all" || (def && def.groups.includes(erFullFilter));
      const matchesSelected = !erSelectedTable || connected.has(tbl);

      box.classList.toggle("is-selected", tbl === erSelectedTable);
      box.classList.toggle("is-dim", !(matchesFilter && matchesSelected));
    });

    if (cap) {
      if (erSelectedTable) {
        const rels = SCHEMA_EDGES.filter(
          ([a, b]) => a.startsWith(erSelectedTable + ".") || b.startsWith(erSelectedTable + ".")
        ).map(([a, b]) => `<code>${a} &harr; ${b}</code>`);
        cap.innerHTML =
          `Selected <strong>${erSelectedTable}</strong> (${rels.length} direct field links): ` +
          (rels.length ? rels.join(" · ") : "Standalone worker heartbeat table.") +
          ` — Click again to clear.`;
      } else {
        cap.textContent =
          "Showing field-to-field links across MongoDB collections and Backblaze B2. Click any table box (or pick a filter above) to isolate its exact keys.";
      }
    }
  }

  function drawConnectorsForInstance(host, edges, isMain) {
    const svg = host.querySelector(":scope > svg.ll-er-svg");
    if (!svg) return;
    if (window.innerWidth <= 900 || host.offsetParent === null) {
      svg.innerHTML = "";
      return;
    }

    const hostRect = host.getBoundingClientRect();
    if (hostRect.width < 20 || hostRect.height < 20) return;
    svg.setAttribute("viewBox", `0 0 ${hostRect.width} ${hostRect.height}`);

    let html = "";
    let sameColCount = 0;

    edges.forEach(([fromKey, toKey]) => {
      const r1El = host.querySelector(`[data-field="${fromKey}"]`);
      const r2El = host.querySelector(`[data-field="${toKey}"]`);
      if (!r1El || !r2El) return;

      const t1 = fromKey.split(".")[0];
      const t2 = toKey.split(".")[0];

      let isActive = false;
      let isDim = false;
      if (isMain) {
        if (erSelectedTable) {
          isActive = t1 === erSelectedTable || t2 === erSelectedTable;
          isDim = !isActive;
        } else if (erFullFilter !== "all") {
          const g1 = SCHEMA_TABLES[t1]?.groups.includes(erFullFilter);
          const g2 = SCHEMA_TABLES[t2]?.groups.includes(erFullFilter);
          isActive = Boolean(g1 && g2);
          isDim = !isActive;
        }
      }

      const r1 = r1El.getBoundingClientRect();
      const r2 = r2El.getBoundingClientRect();
      const y1 = r1.top + r1.height / 2 - hostRect.top;
      const y2 = r2.top + r2.height / 2 - hostRect.top;

      let x1, x2, pathD;
      if (r1.right < r2.left - 12) {
        x1 = r1.right - hostRect.left;
        x2 = r2.left - hostRect.left;
        const mx = (x1 + x2) / 2;
        pathD = `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${mx.toFixed(1)} ${y1.toFixed(1)}, ${mx.toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;
      } else if (r1.left > r2.right + 12) {
        x1 = r1.left - hostRect.left;
        x2 = r2.right - hostRect.left;
        const mx = (x1 + x2) / 2;
        pathD = `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${mx.toFixed(1)} ${y1.toFixed(1)}, ${mx.toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;
      } else {
        sameColCount++;
        x1 = r1.right - hostRect.left;
        x2 = r2.right - hostRect.left;
        const loopX = Math.min(hostRect.width - 8, Math.max(x1, x2) + 14 + (sameColCount % 3) * 5);
        pathD = `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${loopX.toFixed(1)} ${y1.toFixed(1)}, ${loopX.toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;
      }

      const cls = isActive ? "active" : isDim ? "dim" : "";
      html +=
        `<path class="ll-er-edge ${cls}" d="${pathD}" />` +
        `<circle class="ll-er-dot ${cls}" cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="2.7" />` +
        `<circle class="ll-er-dot ${cls}" cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="3.2" />`;
    });

    svg.innerHTML = html;
  }

  function renderAllErDiagrams() {
    erInstances.forEach((inst) => drawConnectorsForInstance(inst.host, inst.edges, inst.interactive));
  }

  function initSchemaDiagrams() {
    erInstances.length = 0;

    renderSchemaBoard(
      "er-full-canvas",
      [
        ["users", "otps", "shops", "files", "b2_bucket"],
        ["customers", "products", "transactions", "customer_insights", "offers"],
        ["templates", "campaigns", "batches", "messages", "system_health"],
      ],
      SCHEMA_EDGES,
      false
    );

    renderSchemaBoard(
      "er-sub-b2",
      [
        ["users", "otps", "shops"],
        ["files", "b2_bucket"],
      ],
      [
        ["users.email", "otps.email"],
        ["users._id", "shops.user_id"],
        ["users._id", "files.user_id"],
        ["shops.id", "files.shop_id"],
        ["files.b2_file_id", "b2_bucket.b2_file_id"],
      ],
      true
    );

    renderSchemaBoard(
      "er-sub-logic12",
      [
        ["shops", "customers", "products"],
        ["transactions", "customer_insights", "offers"],
      ],
      [
        ["shops.id", "customers.shop_id"],
        ["shops.id", "products.shop_id"],
        ["shops.id", "transactions.shop_id"],
        ["customers.customer_id", "transactions.customer_id"],
        ["products.product_id", "transactions.product_id"],
        ["shops.id", "customer_insights.shop_id"],
        ["customers.customer_id", "customer_insights.customer_id"],
        ["products.product_id", "offers.product_ids"],
        ["shops.id", "offers.shop_id"],
      ],
      true
    );

    renderSchemaBoard(
      "er-sub-logic3",
      [
        ["templates", "offers", "campaigns"],
        ["batches", "messages", "system_health"],
      ],
      [
        ["campaigns._id", "batches.campaign_id"],
        ["batches.id", "messages.batch_id"],
        ["campaigns._id", "messages.campaign_id"],
        ["templates.id", "messages.template_id"],
        ["offers.id", "messages.offer_id"],
      ],
      true
    );

    const filterBtns = document.querySelectorAll("#er-filter-bar [data-er-filter]");
    filterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        erFullFilter = btn.getAttribute("data-er-filter") || "all";
        erSelectedTable = null;
        filterBtns.forEach((b) => b.classList.toggle("ll-btn-active", b === btn));
        applyErFullSelection();
        renderAllErDiagrams();
      });
    });

    applyErFullSelection();
    renderAllErDiagrams();
  }

  // ── Boot ──
  window.addEventListener("DOMContentLoaded", () => {
    initNavigation();
    initThemeControls();
    initSectionsAndAccordions();
    initSimulator();
    initOfferSimulator();
    initSchedSimulator();
    initSchemaDiagrams();
    setView("projects");
    window.addEventListener("resize", () =>
      requestAnimationFrame(() => {
        renderSketchBorders();
        renderAllErDiagrams();
      })
    );
    window.addEventListener("orientationchange", () =>
      setTimeout(() => {
        renderSketchBorders();
        renderAllErDiagrams();
      }, 120)
    );
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() =>
        requestAnimationFrame(() => {
          renderSketchBorders();
          renderAllErDiagrams();
        })
      );
    }
  });
})();
