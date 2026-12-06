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
      "behavior-profiler": document.getElementById("view-behavior-profiler"),
      offers: document.getElementById("view-offers"),
      scheduling: document.getElementById("view-scheduling"),
      "db-storage": document.getElementById("view-db-storage"),
      auth: document.getElementById("view-auth"),
      "shop-ingestion": document.getElementById("view-shop-ingestion"),
    };

    const titles = {
      segmentation: "Customer Segmentation",
      "behavior-profiler": "Behavior Profiler & Category Affinity",
      offers: "Offer Matching & Smart Upselling",
      scheduling: "Scheduler, Retry & Queue Recovery",
      "db-storage": "Database & Storage",
      auth: "Auth & JWT Security",
      "shop-ingestion": "Shop Creation & Data Ingestion",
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
      refreshAllScrollBars();
    });
  }

  function initNavigation() {
    document.querySelectorAll("[data-open-project]").forEach((btn) => {
      btn.addEventListener("click", () => setView(btn.getAttribute("data-open-project")));
    });
    document.querySelectorAll("[data-open-module]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mod = btn.getAttribute("data-open-module");
        const targetBpTab = btn.getAttribute("data-target-bp-tab");
        setView(mod);
        if (mod === "behavior-profiler" && targetBpTab) {
          const tabBtn = document.querySelector(`[data-bp-tab="${targetBpTab}"]`);
          if (tabBtn) tabBtn.click();
        }
      });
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
        refreshAllScrollBars();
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
          refreshAllScrollBars();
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
      "data-bp-tab",
      {
        terms: { el: document.getElementById("bp-sec-terms"), title: "1. Terms & What Is Affinity" },
        affinity: { el: document.getElementById("bp-sec-affinity"), title: "2. Product Tags & Affinity Math" },
        walkthrough: { el: document.getElementById("bp-sec-walkthrough"), title: "3. Level 2 Picks & Storage Walkthrough" },
        complementary: { el: document.getElementById("bp-sec-complementary"), title: "4. Complementary Product (Basket Lift)" },
      },
      document.getElementById("bp-active-sec-label")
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

    bindTabGroup(
      "data-auth-tab",
      {
        components: { el: document.getElementById("auth-sec-components"), title: "1. Components, Ciphers & Hashing" },
        flows: { el: document.getElementById("auth-sec-flows"), title: "2. Sign Up, Sign In & Verification Flows" },
      },
      document.getElementById("auth-active-sec-label")
    );

    bindTabGroup(
      "data-ingest-tab",
      {
        terms: { el: document.getElementById("ingest-sec-terms"), title: "1. Term Dictionary" },
        overview: { el: document.getElementById("ingest-sec-overview"), title: "2. Master Overview & Mixed Flow Diagram" },
        part1: { el: document.getElementById("ingest-sec-part1"), title: "Part 1: Shop Creation & Owner Link" },
        part2: { el: document.getElementById("ingest-sec-part2"), title: "Part 2: Creation Overview vs. Shop Dashboard" },
        part3: { el: document.getElementById("ingest-sec-part3"), title: "Part 3: CSV Upload, Backblaze B2 & Column Mapping" },
        part4: { el: document.getElementById("ingest-sec-part4"), title: "Part 4: Extraction, Storage & Cross-Collection Mapping" },
        part5: { el: document.getElementById("ingest-sec-part5"), title: "Part 5: Uploading Same CSV n Times (Duplicates)" },
        part6: { el: document.getElementById("ingest-sec-part6"), title: "Part 6: Fresh Pipeline (First-Time Upload)" },
        part7: { el: document.getElementById("ingest-sec-part7"), title: "Part 7: Level 2 Behavioral Profiler Bridge" },
        part8: { el: document.getElementById("ingest-sec-part8"), title: "Part 8: Refresh Pipeline (Month 2+ & Re-Uploads)" },
        part9: { el: document.getElementById("ingest-sec-part9"), title: "Part 9: Subtle Code Caveats & Edge Cases" },
      },
      document.getElementById("ingest-active-sec-label")
    );

    document.querySelectorAll("[data-jump-ingest-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.getAttribute("data-jump-ingest-tab");
        const tabBtn = document.querySelector(`[data-ingest-tab="${target}"]`);
        if (tabBtn) {
          tabBtn.click();
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      });
    });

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
      `<div class="ll-schema-stage">` +
      `<svg class="ll-er-svg" aria-hidden="true"></svg>` +
      `<div class="ll-schema-cols ${twoCol ? "ll-schema-cols-2" : ""}">${colsHtml}</div>` +
      `</div>`;

    const inst = { host, edges, interactive: containerId === "er-full-canvas" };
    erInstances.push(inst);

    if (containerId === "er-full-canvas") {
      host.querySelectorAll(".ll-schema-box").forEach((box) => {
        box.addEventListener("click", () => {
          const tbl = box.getAttribute("data-table");
          erSelectedTable = erSelectedTable === tbl ? null : tbl;
          applyErFullSelection();
          drawConnectorsForInstance(inst);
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

  function roundedOrthoPath(pts, radius) {
    if (!pts.length) return "";
    if (pts.length === 2) {
      return `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)} L ${pts[1][0].toFixed(1)} ${pts[1][1].toFixed(1)}`;
    }
    let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const [px, py] = pts[i - 1];
      const [cx, cy] = pts[i];
      const [nx, ny] = pts[i + 1];
      const dx1 = cx - px, dy1 = cy - py;
      const dx2 = nx - cx, dy2 = ny - cy;
      const len1 = Math.hypot(dx1, dy1);
      const len2 = Math.hypot(dx2, dy2);
      if (len1 < 0.5 || len2 < 0.5) continue;
      const r = Math.min(radius, len1 / 2, len2 / 2);
      const ax = cx - (dx1 / len1) * r;
      const ay = cy - (dy1 / len1) * r;
      const bx = cx + (dx2 / len2) * r;
      const by = cy + (dy2 / len2) * r;
      d += ` L ${ax.toFixed(1)} ${ay.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)}, ${bx.toFixed(1)} ${by.toFixed(1)}`;
    }
    const last = pts[pts.length - 1];
    d += ` L ${last[0].toFixed(1)} ${last[1].toFixed(1)}`;
    return d;
  }

  function drawConnectorsForInstance(inst) {
    const { host, edges, interactive, isFlow } = inst;
    const stage = host.querySelector(":scope > .ll-schema-stage") || host;
    const svg = stage.querySelector(":scope > svg.ll-er-svg");
    if (!svg) return;
    if (window.innerWidth <= 900 || host.offsetParent === null) {
      svg.innerHTML = "";
      return;
    }

    const stageRect = stage.getBoundingClientRect();
    if (stageRect.width < 20 || stageRect.height < 20) return;
    svg.setAttribute("viewBox", `0 0 ${stageRect.width} ${stageRect.height}`);

    let html = "";
    if (isFlow) {
      const mNorm = `${host.id}-arr`;
      const mAct = `${host.id}-arr-act`;
      const mDim = `${host.id}-arr-dim`;
      html +=
        `<defs>` +
        `<marker id="${mNorm}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">` +
        `<path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="rgba(31,27,24,0.48)" />` +
        `</marker>` +
        `<marker id="${mAct}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">` +
        `<path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="#2f7d6b" />` +
        `</marker>` +
        `<marker id="${mDim}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">` +
        `<path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="rgba(31,27,24,0.16)" />` +
        `</marker>` +
        `</defs>`;
    }

    // Measure every column and map each box to its column index
    const colEls = [...stage.querySelectorAll(".ll-schema-col")];
    const colBounds = colEls.map((colEl) => {
      const boxes = [...colEl.querySelectorAll(".ll-schema-box")];
      let l = Infinity, r = -Infinity, t = Infinity, b = -Infinity;
      boxes.forEach((bx) => {
        const br = bx.getBoundingClientRect();
        l = Math.min(l, br.left - stageRect.left);
        r = Math.max(r, br.right - stageRect.left);
        t = Math.min(t, br.top - stageRect.top);
        b = Math.max(b, br.bottom - stageRect.top);
      });
      if (!boxes.length) {
        const cr = colEl.getBoundingClientRect();
        l = cr.left - stageRect.left;
        r = cr.right - stageRect.left;
        t = cr.top - stageRect.top;
        b = cr.bottom - stageRect.top;
      }
      return { left: l, right: r, top: t, bottom: b };
    });

    const colOfTable = {};
    colEls.forEach((colEl, cIdx) => {
      colEl.querySelectorAll(".ll-schema-box").forEach((bx) => {
        colOfTable[bx.getAttribute("data-table")] = cIdx;
      });
    });

    const globalTop = colBounds.length ? Math.min(...colBounds.map((b) => b.top)) : 20;
    const globalBottom = colBounds.length ? Math.max(...colBounds.map((b) => b.bottom)) : stageRect.height - 20;
    const midCanvasY = (globalTop + globalBottom) / 2;

    // Collect valid edge items & bucket them for non-overlapping corridor tracks
    const items = [];
    const portTotals = {};
    edges.forEach(([fromKey, toKey], idx) => {
      const r1El = stage.querySelector(`[data-field="${fromKey}"]`);
      const r2El = stage.querySelector(`[data-field="${toKey}"]`);
      if (!r1El || !r2El) return;

      const t1 = fromKey.split(".")[0];
      const t2 = toKey.split(".")[0];
      const c1 = colOfTable[t1] ?? 0;
      const c2 = colOfTable[t2] ?? 0;
      const r1 = r1El.getBoundingClientRect();
      const r2 = r2El.getBoundingClientRect();
      const rawY1 = r1.top + r1.height / 2 - stageRect.top;
      const rawY2 = r2.top + r2.height / 2 - stageRect.top;

      let side1 = "R", side2 = "L";
      if (c1 === c2) {
        side1 = "R";
        side2 = "R";
      } else if (c1 > c2) {
        side1 = "L";
        side2 = "R";
      }

      const pKey1 = `${fromKey}:${side1}`;
      const pKey2 = `${toKey}:${side2}`;
      portTotals[pKey1] = (portTotals[pKey1] || 0) + 1;
      portTotals[pKey2] = (portTotals[pKey2] || 0) + 1;

      items.push({
        idx, fromKey, toKey, t1, t2, c1, c2, r1, r2, rawY1, rawY2, side1, side2, pKey1, pKey2,
      });
    });

    // Assign corridor slots per bucket
    const adjBuckets = {};
    const sameBuckets = {};
    const skyList = [];
    const floorList = [];

    items.forEach((it) => {
      const diff = Math.abs(it.c1 - it.c2);
      if (diff === 0) {
        (sameBuckets[it.c1] = sameBuckets[it.c1] || []).push(it);
      } else if (diff === 1) {
        const gIdx = Math.min(it.c1, it.c2);
        (adjBuckets[gIdx] = adjBuckets[gIdx] || []).push(it);
      } else {
        if ((it.rawY1 + it.rawY2) / 2 < midCanvasY) {
          skyList.push(it);
        } else {
          floorList.push(it);
        }
      }
    });

    // Sort adj buckets cleanly so vertical runs layer in order without crossings
    Object.values(adjBuckets).forEach((arr) => {
      arr.sort((a, b) => Math.min(a.rawY1, a.rawY2) - Math.min(b.rawY1, b.rawY2));
      arr.forEach((it, k) => {
        it.laneIdx = k;
        it.laneTotal = arr.length;
      });
    });
    Object.values(sameBuckets).forEach((arr) => {
      arr.sort((a, b) => a.rawY1 - b.rawY2 - (b.rawY1 - a.rawY2));
      arr.forEach((it, k) => {
        it.laneIdx = k;
        it.laneTotal = arr.length;
      });
    });
    skyList.sort((a, b) => a.c1 - b.c1 || a.rawY1 - b.rawY1);
    skyList.forEach((it, k) => {
      it.skyIdx = k;
      it.skyTotal = skyList.length;
    });
    floorList.sort((a, b) => a.c1 - b.c1 || a.rawY1 - b.rawY1);
    floorList.forEach((it, k) => {
      it.floorIdx = k;
      it.floorTotal = floorList.length;
    });

    const portSeen = {};
    function getStaggeredY(rawY, pKey) {
      const tot = portTotals[pKey] || 1;
      const k = portSeen[pKey] || 0;
      portSeen[pKey] = k + 1;
      if (tot <= 1) return rawY;
      const spread = Math.min(10, (tot - 1) * 3);
      return rawY - spread / 2 + (k * spread) / (tot - 1);
    }

    items.forEach((it) => {
      let isActive = false;
      let isDim = false;
      if (isFlow) {
        if (inst.selectedNode) {
          isActive = it.t1 === inst.selectedNode || it.t2 === inst.selectedNode;
          isDim = !isActive;
        } else if (inst.filter && inst.filter !== "all" && inst.nodeGroups) {
          const g1 = inst.nodeGroups[it.t1]?.includes(inst.filter);
          const g2 = inst.nodeGroups[it.t2]?.includes(inst.filter);
          isActive = Boolean(g1 && g2);
          isDim = !isActive;
        }
      } else if (interactive) {
        if (erSelectedTable) {
          isActive = it.t1 === erSelectedTable || it.t2 === erSelectedTable;
          isDim = !isActive;
        } else if (erFullFilter !== "all") {
          const g1 = SCHEMA_TABLES[it.t1]?.groups.includes(erFullFilter);
          const g2 = SCHEMA_TABLES[it.t2]?.groups.includes(erFullFilter);
          isActive = Boolean(g1 && g2);
          isDim = !isActive;
        }
      }

      const y1 = getStaggeredY(it.rawY1, it.pKey1);
      const y2 = getStaggeredY(it.rawY2, it.pKey2);
      const x1 =
        it.side1 === "R"
          ? it.r1.right - stageRect.left
          : it.r1.left - stageRect.left;
      const endOffset = isFlow ? 3.5 : 0;
      const x2 =
        it.side2 === "L"
          ? it.r2.left - stageRect.left - endOffset
          : it.r2.right - stageRect.left + endOffset;

      const pts = [[x1, y1]];
      const diff = Math.abs(it.c1 - it.c2);

      if (diff === 0) {
        // Band A: Same-column staggered loops (col.right + 8 .. +20)
        const isLastCol = it.c1 === colBounds.length - 1;
        const baseRight = colBounds[it.c1].right;
        const maxSpan = isLastCol ? 34 : 12;
        const step = it.laneTotal > 1 ? Math.min(5.5, maxSpan / (it.laneTotal - 1)) : 0;
        const loopX = Math.min(stageRect.width - 8, baseRight + 8 + it.laneIdx * step);
        pts.push([loopX, y1], [loopX, y2], [x2, y2]);
      } else if (diff === 1) {
        // Band C: Central vertical tracks for adjacent columns (col.right + 34 .. next.left - 22)
        const minC = Math.min(it.c1, it.c2);
        const gutL = colBounds[minC].right + 34;
        const gutR = colBounds[minC + 1].left - 22;
        const usable = Math.max(14, gutR - gutL);
        let chX;
        if (it.laneTotal <= 1) {
          chX = (gutL + gutR) / 2;
        } else {
          const step = Math.min(8, usable / (it.laneTotal - 1));
          const span = step * (it.laneTotal - 1);
          chX = (gutL + gutR) / 2 - span / 2 + it.laneIdx * step;
        }
        pts.push([chX, y1], [chX, y2], [x2, y2]);
      } else {
        // Bands B & D + Skyway/Floor overhead/underpass highways for >= 2 column jumps
        const useSky = it.skyIdx !== undefined;
        const trackIdx = useSky ? it.skyIdx : it.floorIdx;
        const trackTot = useSky ? it.skyTotal : it.floorTotal;
        const bandStep = trackTot > 1 ? Math.min(8, 36 / trackTot) : 0;
        const routeY = useSky
          ? Math.max(10, globalTop - 13 - trackIdx * bandStep)
          : Math.min(stageRect.height - 10, globalBottom + 13 + trackIdx * bandStep);

        const vx1 =
          it.side1 === "R"
            ? colBounds[it.c1].right + 22 + (trackIdx % 3) * 3.5
            : colBounds[it.c1].left - 12 - (trackIdx % 3) * 3.5;
        const vx2 =
          it.side2 === "L"
            ? colBounds[it.c2].left - 12 - (trackIdx % 3) * 3.5
            : colBounds[it.c2].right + 22 + (trackIdx % 3) * 3.5;

        pts.push([vx1, y1], [vx1, routeY], [vx2, routeY], [vx2, y2], [x2, y2]);
      }

      const pathD = roundedOrthoPath(pts, 7);
      const cls = isActive ? "active" : isDim ? "dim" : "";
      if (isFlow) {
        const markId = isActive ? `${host.id}-arr-act` : isDim ? `${host.id}-arr-dim` : `${host.id}-arr`;
        html +=
          `<path class="ll-er-edge ${cls}" d="${pathD}" marker-end="url(#${markId})" />` +
          `<circle class="ll-er-dot ${cls}" cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="2.8" />`;
      } else {
        html +=
          `<path class="ll-er-edge ${cls}" d="${pathD}" />` +
          `<circle class="ll-er-dot ${cls}" cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="2.7" />` +
          `<circle class="ll-er-dot ${cls}" cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="3.2" />`;
      }
    });

    svg.innerHTML = html;
  }

  function renderAllErDiagrams() {
    erInstances.forEach((inst) => drawConnectorsForInstance(inst));
  }

  const INGESTION_FLOW_BOARDS = [
    {
      id: "ingest-diag-overview",
      cols: 4,
      captionId: "ingest-flow-caption",
      defaultCaption:
        "Click any box to spotlight its upstream triggers and downstream steps, or choose a phase filter above.",
      colTitles: [
        "Stage 1 · Auth & Store",
        "Stage 2 · Split CSV Branches",
        "Stage 3 · Dedup & Storage",
        "Stage 4 · Intelligence Loop",
      ],
      columns: [
        [
          {
            id: "jwt_auth",
            title: "1. JWT Owner Session",
            tag: "Auth",
            groups: ["all", "setup"],
            rows: [
              { key: "token", name: "access_token / Bearer", badge: "HS256", badgeCls: "uk", meta: "verify" },
              { key: "sub", name: "sub -> user_id", badge: "PK", badgeCls: "pk", meta: "ObjectId" },
            ],
          },
          {
            id: "shop_create",
            title: "2. Create Shop (Part 1)",
            tag: "POST /shops/create",
            tone: "accent",
            groups: ["all", "setup"],
            rows: [
              { key: "guard", name: "(user_id, shop_name)", badge: "UK", badgeCls: "uk", meta: "400 dup" },
              { key: "shop_id", name: "id (UUID shop_id)", badge: "PK", badgeCls: "pk", meta: "uuid4" },
              { key: "cycle", name: "upload_cycle", badge: "", meta: "monthly/weekly" },
            ],
          },
          {
            id: "dash_ui",
            title: "3. Dual UI (Part 2)",
            tag: "Overview -> Shop",
            groups: ["all", "setup"],
            rows: [
              { key: "list", name: "/dashboard cards", badge: "", meta: "pulse + csv" },
              { key: "detail", name: "/shop/{shop_id}", badge: "FK", badgeCls: "fk", meta: "6 zones" },
            ],
          },
        ],
        [
          {
            id: "core_upload",
            title: "4A. Core CSV Upload",
            tag: "Part 3 · /upload",
            tone: "accent",
            groups: ["all", "csv"],
            rows: [
              { key: "hash", name: "SHA-256 content_hash", badge: "UK", badgeCls: "uk", meta: "check B2" },
              { key: "b2", name: "Backblaze B2 + db.files", badge: "B2", badgeCls: "pk", meta: "skip if dup" },
              { key: "headers", name: "Peek row 0 headers", badge: "", meta: "suggest map" },
            ],
          },
          {
            id: "core_map",
            title: "5A. Map & Process",
            tag: "Part 3 · /process",
            groups: ["all", "csv"],
            rows: [
              { key: "modal", name: "ColumnMappingModal", badge: "", meta: "arbitrary hdr" },
              { key: "write", name: "Clean + attach shop_id", badge: "FK", badgeCls: "fk", meta: "DB write" },
            ],
          },
          {
            id: "offers_ram",
            title: "4B. Offers CSV (RAM)",
            tag: "No B2",
            tone: "amber",
            groups: ["all", "csv"],
            rows: [
              { key: "ram", name: "POST /offers/upload-csv", badge: "", meta: "UTF-8/Latin1" },
              { key: "check", name: "Check all product_ids", badge: "FK", badgeCls: "fk", meta: "all-or-nothing" },
            ],
          },
        ],
        [
          {
            id: "cust_prod_db",
            title: "6A. Customers & Products",
            tag: "Parts 4 & 5",
            tone: "accent",
            groups: ["all", "csv"],
            rows: [
              { key: "cust", name: "db.customers", badge: "UK", badgeCls: "uk", meta: "(shop_id, phone)" },
              { key: "prod", name: "db.products", badge: "UK", badgeCls: "uk", meta: "(shop_id, pid)" },
              { key: "edit", name: "Manual Premium/Bulk", badge: "UI", badgeCls: "fk", meta: "Save & Recalc" },
            ],
          },
          {
            id: "tx_db",
            title: "6B. Transactions Store",
            tag: "2-Layer Shield",
            tone: "amber",
            groups: ["all", "csv", "intel"],
            rows: [
              { key: "wipe", name: "period_tag wipe (YYYY-MM)", badge: "DEL", badgeCls: "fk", meta: "month scoped" },
              { key: "idx6", name: "6-tuple unique_row", badge: "UK", badgeCls: "uk", meta: "bulk skip" },
            ],
          },
          {
            id: "offers_db",
            title: "6C. Offers Collection",
            tag: "Part 5 Warning",
            tone: "danger",
            groups: ["all", "csv"],
            rows: [
              { key: "raw", name: "db.offers insert_one", badge: "NODUP", badgeCls: "warn", meta: "new uuid4()" },
              { key: "dup", name: "n uploads -> n copies", badge: "", meta: "manual clean" },
            ],
          },
        ],
        [
          {
            id: "fresh_l1",
            title: "7. Fresh / Level 1 RFM+B",
            tag: "Part 6",
            groups: ["all", "intel"],
            rows: [
              { key: "hist", name: "Read ALL shop history", badge: "ALL", badgeCls: "pk", meta: "not delta" },
              { key: "rfmb", name: "Percentiles + MAD+IPT", badge: "", meta: "old_seg={}|prev" },
            ],
          },
          {
            id: "prof_l2",
            title: "8. Behavior Profiler",
            tag: "Part 7 Bridge",
            tone: "amber",
            groups: ["all", "intel"],
            rows: [
              { key: "aff", name: "30d decay Affinity + Tags", badge: "L2", badgeCls: "fk", meta: "category" },
              { key: "picks", name: "*_id vs Fallbacks + Lift", badge: "", meta: "Logic 02 ->" },
            ],
          },
          {
            id: "refresh_db",
            title: "9. Refresh & Persist",
            tag: "Part 8",
            tone: "accent",
            groups: ["all", "intel"],
            rows: [
              { key: "ups", name: "db.customer_insights", badge: "PK", badgeCls: "pk", meta: "upsert + diff" },
              { key: "dorm", name: "Absent -> dormant", badge: "", meta: "0 dropped" },
            ],
          },
        ],
      ],
      edges: [
        ["jwt_auth.sub", "shop_create.guard"],
        ["shop_create.shop_id", "dash_ui.detail"],
        ["dash_ui.detail", "core_upload.hash"],
        ["dash_ui.detail", "offers_ram.ram"],
        ["core_upload.headers", "core_map.modal"],
        ["core_map.write", "cust_prod_db.cust"],
        ["core_map.write", "tx_db.wipe"],
        ["offers_ram.check", "offers_db.raw"],
        ["cust_prod_db.prod", "offers_ram.check"],
        ["tx_db.idx6", "fresh_l1.hist"],
        ["cust_prod_db.edit", "fresh_l1.hist"],
        ["fresh_l1.rfmb", "prof_l2.aff"],
        ["prof_l2.picks", "refresh_db.ups"],
        ["refresh_db.ups", "dash_ui.detail"],
      ],
    },
    {
      id: "ingest-diag-part1",
      cols: 3,
      colTitles: ["Step 1 · Auth & Inputs", "Step 2 · Index & UUID", "Step 3 · Mongo & UI"],
      columns: [
        [
          {
            id: "p1_ui",
            title: "Add New Shop Modal",
            tag: "DashboardPage.js",
            rows: [
              { key: "name", name: "shop_name", badge: "REQ", badgeCls: "uk", meta: "Kaveri Mart" },
              { key: "cycle", name: "upload_cycle", badge: "", meta: "monthly|weekly" },
            ],
          },
          {
            id: "p1_jwt",
            title: "get_current_user",
            tag: "middleware/auth.py",
            rows: [
              { key: "cookie", name: "access_token / Bearer", badge: "JWT", badgeCls: "uk", meta: "HS256" },
              { key: "uid", name: "user_id (sub)", badge: "FK", badgeCls: "fk", meta: "db.users._id" },
            ],
          },
        ],
        [
          {
            id: "p1_guard",
            title: "unique_user_shop_name",
            tag: "Compound Index",
            tone: "amber",
            rows: [
              { key: "pair", name: "(user_id, shop_name)", badge: "UK", badgeCls: "uk", meta: "unique=True" },
              { key: "err", name: "Same owner duplicate", badge: "400", badgeCls: "warn", meta: "blocked" },
              { key: "other", name: "Different owner same name", badge: "OK", badgeCls: "pk", meta: "allowed" },
            ],
          },
          {
            id: "p1_svc",
            title: "ShopService.create_shop",
            tag: "shop_service.py",
            tone: "accent",
            rows: [
              { key: "gen", name: "id = str(uuid.uuid4())", badge: "PK", badgeCls: "pk", meta: "public shop_id" },
            ],
          },
        ],
        [
          {
            id: "p1_doc",
            title: "db.shops Document",
            tag: "MongoDB",
            tone: "accent",
            rows: [
              { key: "id", name: "id (shop_id UUID)", badge: "PK", badgeCls: "pk", meta: "b7f9c120..." },
              { key: "uid", name: "user_id", badge: "FK", badgeCls: "fk", meta: "665f1a9c..." },
              { key: "cycle", name: "upload_cycle", badge: "", meta: "monthly" },
            ],
          },
          {
            id: "p1_route",
            title: "Navigate to Store",
            tag: "React Router",
            rows: [
              { key: "go", name: "/shop/{shop_id}", badge: "GO", badgeCls: "pk", meta: "ShopDashboard" },
            ],
          },
        ],
      ],
      edges: [
        ["p1_ui.name", "p1_guard.pair"],
        ["p1_jwt.uid", "p1_guard.pair"],
        ["p1_guard.pair", "p1_svc.gen"],
        ["p1_svc.gen", "p1_doc.id"],
        ["p1_jwt.uid", "p1_doc.uid"],
        ["p1_doc.id", "p1_route.go"],
      ],
    },
    {
      id: "ingest-diag-part2",
      cols: 2,
      colTitles: ["Level 1 · Shop Overview (/dashboard)", "Level 2 · Inside Shop (/shop/{shop_id})"],
      columns: [
        [
          {
            id: "p2_list",
            title: "GET /api/shops/list",
            tag: "DashboardPage.js",
            rows: [
              { key: "modal", name: "Add Shop Modal", badge: "", meta: "name + cycle" },
              { key: "counts", name: "Store Counts", badge: "", meta: "cust/prod/tx" },
              { key: "pulse", name: "Live Pulse Bar", badge: "", meta: "sentPct% + fail" },
              { key: "ribbon", name: "CSV Status Ribbon", badge: "FILES", badgeCls: "pk", meta: "Uploaded/Pend" },
              { key: "open", name: "Open Shop Button", badge: "GO", badgeCls: "pk", meta: "-> /shop/{id}" },
            ],
          },
        ],
        [
          {
            id: "p2_zones",
            title: "GET /api/shops/{shop_id}",
            tag: "Zones 1 to 5",
            tone: "accent",
            rows: [
              { key: "active", name: "1. Active Delivery Ribbon", badge: "", meta: "if total>0" },
              { key: "actions", name: "2. Offers · Monitor · Campaign", badge: "", meta: "Top Action Bar" },
              { key: "cards", name: "3. 3 CSV Upload Cards", badge: "CSV", badgeCls: "fk", meta: "Cust/Prod/Tx" },
              { key: "rfm", name: "4. RFMChart ($lookup)", badge: "JOIN", badgeCls: "pk", meta: "null -> boring" },
              { key: "behav", name: "5. Behavioral Panel + Edit", badge: "EDIT", badgeCls: "fk", meta: "Save & Recalc" },
            ],
          },
          {
            id: "p2_danger",
            title: "Zone 6 · Danger Controls",
            tag: "Cleanup Scope",
            tone: "danger",
            rows: [
              { key: "camp", name: "DELETE /campaign", badge: "SAFE", badgeCls: "fk", meta: "msgs/batch only" },
              { key: "shop", name: "DELETE /shops/{id}", badge: "WIPE", badgeCls: "warn", meta: "all collections" },
            ],
          },
        ],
      ],
      edges: [
        ["p2_list.open", "p2_zones.active"],
        ["p2_list.counts", "p2_zones.rfm"],
        ["p2_list.ribbon", "p2_zones.cards"],
        ["p2_zones.cards", "p2_zones.behav"],
      ],
    },
    {
      id: "ingest-diag-part3",
      cols: 3,
      colTitles: ["Step 1 · Upload & Hash", "SHA-256 Hash Decision", "Map Headers & Step 2 Process"],
      columns: [
        [
          {
            id: "p3_up",
            title: "POST /upload/{data_type}",
            tag: "Step 1",
            rows: [
              { key: "ext", name: "Check .csv & <= 100 MB", badge: "GUARD", badgeCls: "uk", meta: "MIME check" },
              { key: "sha", name: "SHA-256(file_bytes)", badge: "HASH", badgeCls: "fk", meta: "64-hex digest" },
            ],
          },
        ],
        [
          {
            id: "p3_hit",
            title: "Hash Match Found",
            tag: "duplicate: true",
            tone: "amber",
            rows: [
              { key: "skip", name: "Skip Backblaze B2 upload", badge: "SKIP", badgeCls: "fk", meta: "0 new B2 bytes" },
              { key: "reuse", name: "Return existing file_id", badge: "ID", badgeCls: "uk", meta: "allow remap" },
            ],
          },
          {
            id: "p3_miss",
            title: "New CSV Content",
            tag: "Upload to B2",
            tone: "accent",
            rows: [
              { key: "b2", name: "users/{uid}/files/{ts}_{uuid8}", badge: "B2", badgeCls: "pk", meta: "b2_file_id" },
              { key: "db", name: "Insert db.files meta", badge: "PK", badgeCls: "pk", meta: "content_hash" },
            ],
          },
        ],
        [
          {
            id: "p3_map",
            title: "Header Peek & Modal",
            tag: "nrows = 0",
            rows: [
              { key: "sugg", name: "_suggest_mapping_for_type", badge: "", meta: "Buyer Mobile->phone" },
              { key: "confirm", name: "ColumnMappingModal", badge: "UI", badgeCls: "uk", meta: "owner confirm" },
            ],
          },
          {
            id: "p3_proc",
            title: "POST /process/{type}/{file_id}",
            tag: "Step 2",
            tone: "accent",
            rows: [
              { key: "dl", name: "Re-download B2 bytes", badge: "B2", badgeCls: "pk", meta: "rename cols" },
              { key: "ins", name: "Write Mongo + recalc if Tx", badge: "RUN", badgeCls: "pk", meta: "L1 + L2" },
            ],
          },
        ],
      ],
      edges: [
        ["p3_up.sha", "p3_hit.skip"],
        ["p3_up.sha", "p3_miss.b2"],
        ["p3_hit.reuse", "p3_map.sugg"],
        ["p3_miss.db", "p3_map.sugg"],
        ["p3_map.confirm", "p3_proc.dl"],
      ],
    },
    {
      id: "ingest-diag-part4",
      cols: 3,
      colTitles: ["Tenant & Cloud Root", "Uploaded Entities (shop_id)", "Joined Events & Insights"],
      columns: [
        [
          {
            id: "p4_users",
            title: "db.users",
            tag: "Owner",
            rows: [{ key: "id", name: "_id", badge: "PK", badgeCls: "pk", meta: "user_id" }],
          },
          {
            id: "p4_shops",
            title: "db.shops",
            tag: "Tenant Root",
            tone: "accent",
            rows: [
              { key: "id", name: "id (shop_id)", badge: "PK", badgeCls: "pk", meta: "UUID" },
              { key: "uid", name: "user_id", badge: "FK", badgeCls: "fk", meta: "owner" },
            ],
          },
          {
            id: "p4_files",
            title: "db.files",
            tag: "Archive",
            rows: [
              { key: "id", name: "_id (file_id)", badge: "PK", badgeCls: "pk", meta: "B2 ref" },
              { key: "sid", name: "shop_id", badge: "FK", badgeCls: "fk", meta: "UUID" },
            ],
          },
        ],
        [
          {
            id: "p4_cust",
            title: "db.customers",
            tag: "Identity Only",
            rows: [
              { key: "sid", name: "shop_id + file_id", badge: "FK", badgeCls: "fk", meta: "tenant" },
              { key: "cid", name: "customer_id (or phone)", badge: "UK", badgeCls: "uk", meta: "C1" },
            ],
          },
          {
            id: "p4_prod",
            title: "db.products",
            tag: "Catalog",
            rows: [
              { key: "sid", name: "shop_id", badge: "FK", badgeCls: "fk", meta: "tenant" },
              { key: "pid", name: "product_id", badge: "PK", badgeCls: "pk", meta: "P04" },
              { key: "tags", name: "is_premium / is_bulk", badge: "", meta: "Q80 + regex" },
            ],
          },
          {
            id: "p4_off",
            title: "db.offers",
            tag: "Promotions",
            tone: "amber",
            rows: [
              { key: "sid", name: "shop_id", badge: "FK", badgeCls: "fk", meta: "tenant" },
              { key: "pids", name: "product_ids[]", badge: "FK", badgeCls: "fk", meta: "checked in DB" },
            ],
          },
        ],
        [
          {
            id: "p4_tx",
            title: "db.transactions",
            tag: "Purchase Lines",
            tone: "accent",
            rows: [
              { key: "cid", name: "customer_id", badge: "FK", badgeCls: "fk", meta: "-> Customers" },
              { key: "pid", name: "product_id + category", badge: "FK", badgeCls: "fk", meta: "-> Products" },
              { key: "ptag", name: "period_tag", badge: "", meta: "2026-05" },
            ],
          },
          {
            id: "p4_ins",
            title: "db.customer_insights",
            tag: "Unified Output",
            tone: "accent",
            rows: [
              { key: "key", name: "(shop_id, customer_id)", badge: "UK", badgeCls: "uk", meta: "1 doc/buyer" },
              { key: "data", name: "RFM+B + L2 favorites", badge: "", meta: "-> Offers" },
            ],
          },
        ],
      ],
      edges: [
        ["p4_users.id", "p4_shops.uid"],
        ["p4_shops.id", "p4_files.sid"],
        ["p4_files.id", "p4_cust.sid"],
        ["p4_shops.id", "p4_cust.sid"],
        ["p4_shops.id", "p4_prod.sid"],
        ["p4_shops.id", "p4_off.sid"],
        ["p4_cust.cid", "p4_tx.cid"],
        ["p4_prod.pid", "p4_tx.pid"],
        ["p4_prod.pid", "p4_off.pids"],
        ["p4_tx.ptag", "p4_ins.key"],
        ["p4_ins.data", "p4_off.pids"],
      ],
    },
    {
      id: "ingest-diag-part5",
      cols: 3,
      colTitles: ["Trigger & File Hash Layer", "Catalog Upsert Layers", "Transactions & Offers Layers"],
      columns: [
        [
          {
            id: "p5_trig",
            title: "n-th CSV Re-Upload",
            tag: "Same File 5x",
            rows: [
              { key: "same", name: "Identical bytes uploaded", badge: "SHA", badgeCls: "uk", meta: "tries 2..5" },
              { key: "edit", name: "1 comma edited", badge: "NEW", badgeCls: "fk", meta: "new B2 audit" },
            ],
          },
          {
            id: "p5_b2",
            title: "1. Backblaze B2 & db.files",
            tag: "SHA-256 Index",
            tone: "accent",
            rows: [
              { key: "idx", name: "unique_file_content_hash", badge: "UK", badgeCls: "uk", meta: "4-field key" },
              { key: "act", name: "Skip B2 upload on match", badge: "OK", badgeCls: "pk", meta: "duplicate: true" },
            ],
          },
        ],
        [
          {
            id: "p5_cust",
            title: "2. Customers (db.customers)",
            tag: "Double Dedup",
            tone: "accent",
            rows: [
              { key: "mem", name: "Python in-file phone dedup", badge: "1st", badgeCls: "pk", meta: "skip blank" },
              { key: "ups", name: "Upsert (shop_id, phone)", badge: "UK", badgeCls: "uk", meta: "keep first_seen" },
            ],
          },
          {
            id: "p5_prod",
            title: "3. Products (db.products)",
            tag: "Accumulation",
            tone: "accent",
            rows: [
              { key: "ups", name: "Upsert (shop_id, product_id)", badge: "UK", badgeCls: "uk", meta: "0 dup SKUs" },
              { key: "keep", name: "Older SKUs stay intact", badge: "OK", badgeCls: "pk", meta: "no delete" },
            ],
          },
        ],
        [
          {
            id: "p5_tx",
            title: "4. Transactions",
            tag: "2-Layer Shield",
            tone: "amber",
            rows: [
              { key: "layA", name: "Layer A: delete period_tag", badge: "WIPE", badgeCls: "fk", meta: "same YYYY-MM" },
              { key: "layB", name: "Layer B: 6-tuple unique idx", badge: "UK", badgeCls: "uk", meta: "ordered=False" },
            ],
          },
          {
            id: "p5_off",
            title: "5. Offers CSV",
            tag: "Exception!",
            tone: "danger",
            rows: [
              { key: "nob2", name: "Bypasses B2 & db.files", badge: "SKIP", badgeCls: "warn", meta: "direct RAM" },
              { key: "ins", name: "insert_one() new uuid4()", badge: "NODUP", badgeCls: "warn", meta: "3x = 3x offers!" },
            ],
          },
        ],
      ],
      edges: [
        ["p5_trig.same", "p5_b2.idx"],
        ["p5_trig.edit", "p5_cust.mem"],
        ["p5_b2.act", "p5_cust.ups"],
        ["p5_b2.act", "p5_prod.ups"],
        ["p5_b2.act", "p5_tx.layA"],
        ["p5_trig.same", "p5_off.nob2"],
      ],
    },
    {
      id: "ingest-diag-part6",
      cols: 3,
      colTitles: ["Step 1 · Trigger & Init", "Step 2 · Aggregate & Rank", "Step 3 · Dynamic Waterfall"],
      columns: [
        [
          {
            id: "p6_trig",
            title: "CSV Auto-Run Matrix",
            tag: "Month 1 Triggers",
            rows: [
              { key: "cp", name: "Customers / Products CSV", badge: "NO", badgeCls: "uk", meta: "no auto run" },
              { key: "tx", name: "Transactions CSV / Edit Save", badge: "RUN", badgeCls: "pk", meta: "triggers L1+L2" },
            ],
          },
          {
            id: "p6_init",
            title: "Fresh State Setup",
            tag: "old_segments = {}",
            rows: [
              { key: "clk", name: "today = tx_max (2026-05-30)", badge: "CLK", badgeCls: "fk", meta: "staleness logged" },
              { key: "prev", name: "previous_segment = None", badge: "", meta: "was_high=False" },
            ],
          },
        ],
        [
          {
            id: "p6_agg",
            title: "6 Raw Customer Metrics",
            tag: "All shop_id Rows",
            tone: "accent",
            rows: [
              { key: "rfm", name: "R(days), F(dates), M(Rs)", badge: "RFM", badgeCls: "pk", meta: "Asha:0d,2v,4.2k" },
              { key: "bulk", name: "count, qty, bulkiness, IPT", badge: "B", badgeCls: "pk", meta: "qty / freq" },
            ],
          },
          {
            id: "p6_rank",
            title: "Adaptive Percentiles",
            tag: "compute_dynamic_rfm_b",
            tone: "accent",
            rows: [
              { key: "prfm", name: "p_r, p_f, p_m, p_b", badge: "0..1", badgeCls: "uk", meta: "empirical" },
              { key: "val", name: "value_score = (p_r+p_f+p_m)/3", badge: "VAL", badgeCls: "pk", meta: "Asha: 0.958" },
            ],
          },
        ],
        [
          {
            id: "p6_cut",
            title: "Dynamic Store Thresholds",
            tag: "MAD + IPT",
            tone: "amber",
            rows: [
              { key: "pct", name: "p80_value=0.858 | p25=0.375", badge: "CUT", badgeCls: "fk", meta: "cohort-driven" },
              { key: "ch", name: "base_churn_thresh = 18.12d", badge: "MAD", badgeCls: "fk", meta: "2*med / sigma / IPT" },
            ],
          },
          {
            id: "p6_seg",
            title: "Assigned Segments -> DB",
            tag: "5 Waterfall Tiers",
            tone: "accent",
            rows: [
              { key: "res", name: "Asha->vip | Ravi->loyal", badge: "OUT", badgeCls: "pk", meta: "Neha->bulk" },
              { key: "guard", name: "Vikram: p_m<0.6 -> boring", badge: "SAFE", badgeCls: "uk", meta: "-> Part 7" },
            ],
          },
        ],
      ],
      edges: [
        ["p6_trig.tx", "p6_init.clk"],
        ["p6_init.clk", "p6_agg.rfm"],
        ["p6_agg.bulk", "p6_rank.prfm"],
        ["p6_rank.val", "p6_cut.pct"],
        ["p6_cut.ch", "p6_seg.res"],
      ],
    },
    {
      id: "ingest-diag-part7",
      cols: 3,
      colTitles: ["Inputs From Level 1", "build_customer_profiles()", "Storage Split & Consumers"],
      columns: [
        [
          {
            id: "p7_in",
            title: "Inputs Handed to Profiler",
            tag: "insights_service.py",
            rows: [
              { key: "tx", name: "tx_df (all shop history)", badge: "DF", badgeCls: "uk", meta: "Mongo rows" },
              { key: "prod", name: "products_df + overrides", badge: "DF", badgeCls: "uk", meta: "Q80 / UI flags" },
              { key: "seg", name: "today + segment_map", badge: "MAP", badgeCls: "pk", meta: "Level 1 output" },
            ],
          },
        ],
        [
          {
            id: "p7_ab",
            title: "Steps A & B · Tags & Taste",
            tag: "level2_profiler.py",
            tone: "accent",
            rows: [
              { key: "tag", name: "Step A: Premium Q80 + Bulk", badge: "A", badgeCls: "pk", meta: "see Logic 02" },
              { key: "aff", name: "Step B: 30d Decay Affinity", badge: "B", badgeCls: "pk", meta: "favorite_cat" },
            ],
          },
          {
            id: "p7_cd",
            title: "Steps C & D · Picks & Lift",
            tag: "level2_profiler.py",
            tone: "amber",
            rows: [
              { key: "ids", name: "Step C: *_id vs Fallback + TopN", badge: "C", badgeCls: "fk", meta: "10 / 8 / 5" },
              { key: "lift", name: "Step D: 2-Tier Basket Lift", badge: "D", badgeCls: "fk", meta: "co_cnt >= 2" },
            ],
          },
        ],
        [
          {
            id: "p7_store",
            title: "3-Collection Storage Split",
            tag: "MongoDB",
            tone: "accent",
            rows: [
              { key: "ins", name: "db.customer_insights", badge: "TRUTH", badgeCls: "pk", meta: "L1 + 15 L2 fields" },
              { key: "cust", name: "db.customers / products", badge: "SPLIT", badgeCls: "uk", meta: "identity / flags" },
            ],
          },
          {
            id: "p7_use",
            title: "Downstream Activation",
            tag: "Consumers",
            rows: [
              { key: "off", name: "OffersService (3-Stage)", badge: "ID", badgeCls: "pk", meta: "reads *_id only" },
              { key: "msg", name: "BatchService + Shop UI", badge: "TXT", badgeCls: "fk", meta: "{{vars}} + chips" },
            ],
          },
        ],
      ],
      edges: [
        ["p7_in.tx", "p7_ab.tag"],
        ["p7_in.prod", "p7_ab.tag"],
        ["p7_in.seg", "p7_cd.ids"],
        ["p7_ab.aff", "p7_cd.ids"],
        ["p7_cd.lift", "p7_store.ins"],
        ["p7_store.ins", "p7_use.off"],
        ["p7_store.ins", "p7_use.msg"],
      ],
    },
    {
      id: "ingest-diag-part8",
      cols: 3,
      colTitles: ["Step 1 · Period & Snapshot", "Step 2 · Full-History Re-Score", "Step 3 · Upsert & Dormant Sweep"],
      columns: [
        [
          {
            id: "p8_write",
            title: "Month 2 / Flag Trigger",
            tag: "June 2026 CSV",
            rows: [
              { key: "m2", name: "Insert 2026-06 (keep 05)", badge: "ADD", badgeCls: "pk", meta: "or wipe 05 only" },
              { key: "all", name: "Load May + June history", badge: "ALL", badgeCls: "uk", meta: "never delta-only" },
            ],
          },
          {
            id: "p8_snap",
            title: "Snapshot Previous Tier",
            tag: "Before Recalc",
            tone: "amber",
            rows: [
              { key: "prev", name: "old_segments -> previous_seg", badge: "SNAP", badgeCls: "fk", meta: "Ravi: loyal" },
              { key: "high", name: "was_high_tier = True/False", badge: "FLAG", badgeCls: "fk", meta: "protects drops" },
            ],
          },
        ],
        [
          {
            id: "p8_clk",
            title: "Advance Clock & Churn",
            tag: "today +31d",
            tone: "accent",
            rows: [
              { key: "rshift", name: "today = 2026-06-30 (+31d)", badge: "CLK", badgeCls: "pk", meta: "Ravi: 4d->35d" },
              { key: "m2sum", name: "Asha M: 4.2k->7.7k (F 2->4)", badge: "SUM", badgeCls: "pk", meta: "cumulative" },
            ],
          },
          {
            id: "p8_l2",
            title: "Level 2 Time Decay",
            tag: "30-Day Half-Life",
            rows: [
              { key: "dec", name: "May weights * ~0.49x", badge: "EXP", badgeCls: "fk", meta: "June buys lead" },
              { key: "cap", name: "Resize top_n_product_ids", badge: "CAP", badgeCls: "uk", meta: "loyal 10 -> risk 5" },
            ],
          },
        ],
        [
          {
            id: "p8_ups",
            title: "Non-Destructive Upsert",
            tag: "db.customer_insights",
            tone: "accent",
            rows: [
              { key: "chg", name: "segment_changed = (prev!=new)", badge: "DIFF", badgeCls: "pk", meta: "Ravi -> at_risk" },
              { key: "ts", name: "Update timestamps", badge: "OK", badgeCls: "pk", meta: "powers win-back" },
            ],
          },
          {
            id: "p8_dorm",
            title: "Absent Buyer Sweep",
            tag: "Zero Drops",
            tone: "danger",
            rows: [
              { key: "miss", name: "In old insights, 0 remaining Tx", badge: "SWEEP", badgeCls: "warn", meta: "e.g. period wipe" },
              { key: "set", name: "Flip segment = \"dormant\"", badge: "SAFE", badgeCls: "uk", meta: "record retained" },
            ],
          },
        ],
      ],
      edges: [
        ["p8_write.all", "p8_snap.prev"],
        ["p8_snap.high", "p8_clk.rshift"],
        ["p8_write.m2", "p8_clk.m2sum"],
        ["p8_clk.rshift", "p8_l2.dec"],
        ["p8_l2.cap", "p8_ups.chg"],
        ["p8_snap.prev", "p8_ups.chg"],
        ["p8_snap.prev", "p8_dorm.miss"],
        ["p8_dorm.miss", "p8_dorm.set"],
      ],
    },
    {
      id: "ingest-diag-part9",
      cols: 2,
      colTitles: ["Upload & Order Caveats (#1, #2, #5)", "Keys, Fallbacks & Deletion (#3, #4, #6)"],
      columns: [
        [
          {
            id: "p9_up",
            title: "Upload Pipeline Edge Cases",
            tag: "Before Uploading",
            tone: "danger",
            rows: [
              { key: "c1", name: "#1 Offers CSV Re-Upload", badge: "NODUP", badgeCls: "warn", meta: "appends dup rows" },
              { key: "c2", name: "#2 Products Uploaded Last", badge: "ORDER", badgeCls: "warn", meta: "Tx stamped Unknown" },
            ],
          },
          {
            id: "p9_ext",
            title: "File Extension Guard vs Parser",
            tag: "Route Rule #5",
            rows: [
              { key: "c5", name: "/upload/{type} checks .csv", badge: ".CSV", badgeCls: "uk", meta: "strict in UI" },
            ],
          },
        ],
        [
          {
            id: "p9_keys",
            title: "ID Separation & Join Keys",
            tag: "Caveats #3 & #6",
            tone: "amber",
            rows: [
              { key: "c3", name: "#3 Personal *_id vs Fallbacks", badge: "SPLIT", badgeCls: "fk", meta: "score vs WhatsApp" },
              { key: "c6", name: "#6 phone vs customer_id join", badge: "KEY", badgeCls: "uk", meta: "$ifNull alignment" },
            ],
          },
          {
            id: "p9_del",
            title: "Deletion Cleanup Scope",
            tag: "Caveat #4",
            rows: [
              { key: "fdel", name: "DELETE /files/file/{id}", badge: "B2+DB", badgeCls: "pk", meta: "removes B2 + meta" },
              { key: "sdel", name: "DELETE /shops/{id}", badge: "DB ONLY", badgeCls: "fk", meta: "11 colls, keeps B2" },
            ],
          },
        ],
      ],
      edges: [
        ["p9_up.c2", "p9_keys.c3"],
        ["p9_up.c2", "p9_keys.c6"],
        ["p9_ext.c5", "p9_del.fdel"],
        ["p9_keys.c6", "p9_del.sdel"],
      ],
    },
  ];

  function renderFlowDiagramBoard(spec) {
    const host = document.getElementById(spec.id);
    if (!host) return;

    const nodeGroups = {};
    const flatNodes = [];
    spec.columns.forEach((colNodes) =>
      colNodes.forEach((n) => {
        flatNodes.push(n);
        if (n.groups) nodeGroups[n.id] = n.groups;
      })
    );

    const colsClass =
      spec.cols === 4 ? "ll-schema-cols-4" : spec.cols === 2 ? "ll-schema-cols-2" : "";

    const colsHtml = spec.columns
      .map((colNodes, idx) => {
        const colHead =
          spec.colTitles && spec.colTitles[idx]
            ? `<div class="ll-schema-col-label">${spec.colTitles[idx]}</div>`
            : "";
        const boxesHtml = colNodes
          .map((node) => {
            const toneCls =
              node.tone === "accent"
                ? "box-accent"
                : node.tone === "amber"
                ? "box-amber"
                : node.tone === "danger"
                ? "box-danger"
                : "";
            const rowsHtml = node.rows
              .map((r) => {
                const badge = r.badge
                  ? `<span class="ll-skey ${r.badgeCls || "uk"}">${r.badge}</span>`
                  : "";
                return (
                  `<div class="ll-srow" data-field="${node.id}.${r.key}">` +
                  `<span class="ll-sname">${r.name}</span>` +
                  `<span class="ll-smeta">${badge}<span>${r.meta}</span></span>` +
                  `</div>`
                );
              })
              .join("");

            const mobLinks = spec.edges
              .filter(([a, b]) => a.startsWith(node.id + ".") || b.startsWith(node.id + "."))
              .map(([a, b]) => `<span class="ll-stat-chip">${a.split(".")[0]} &rarr; ${b.split(".")[0]}</span>`)
              .join("");

            return (
              `<div class="ll-schema-box ${toneCls}" data-table="${node.id}">` +
              `<div class="ll-shead"><span>${node.title}</span><span class="ll-shead-tag">${node.tag}</span></div>` +
              `<div class="ll-srows">${rowsHtml}</div>` +
              (mobLinks ? `<div class="ll-schema-mob-links">${mobLinks}</div>` : "") +
              `</div>`
            );
          })
          .join("");
        return `<div class="ll-schema-col">${colHead}${boxesHtml}</div>`;
      })
      .join("");

    host.innerHTML =
      `<div class="ll-schema-stage">` +
      `<svg class="ll-er-svg" aria-hidden="true"></svg>` +
      `<div class="ll-schema-cols ${colsClass}">${colsHtml}</div>` +
      `</div>`;

    const inst = {
      host,
      edges: spec.edges,
      interactive: true,
      isFlow: true,
      selectedNode: null,
      filter: "all",
      nodeGroups,
    };
    erInstances.push(inst);

    function applyFlowSelection() {
      const connected = new Set();
      if (inst.selectedNode) {
        connected.add(inst.selectedNode);
        spec.edges.forEach(([a, b]) => {
          const ta = a.split(".")[0];
          const tb = b.split(".")[0];
          if (ta === inst.selectedNode) connected.add(tb);
          if (tb === inst.selectedNode) connected.add(ta);
        });
      }
      host.querySelectorAll(".ll-schema-box").forEach((box) => {
        const nid = box.getAttribute("data-table");
        const groups = nodeGroups[nid];
        const matchesFilter = inst.filter === "all" || (groups && groups.includes(inst.filter));
        const matchesSelected = !inst.selectedNode || connected.has(nid);
        box.classList.toggle("is-selected", nid === inst.selectedNode);
        box.classList.toggle("is-dim", !(matchesFilter && matchesSelected));
      });
      if (spec.captionId) {
        const capEl = document.getElementById(spec.captionId);
        if (capEl) {
          if (inst.selectedNode) {
            const nodeObj = flatNodes.find((n) => n.id === inst.selectedNode);
            const relCount = spec.edges.filter(
              ([a, b]) => a.startsWith(inst.selectedNode + ".") || b.startsWith(inst.selectedNode + ".")
            ).length;
            capEl.innerHTML =
              `Selected <strong>${nodeObj ? nodeObj.title : inst.selectedNode}</strong> ` +
              `(${relCount} direct flow links highlighted) — Click again to clear.`;
          } else {
            capEl.textContent = spec.defaultCaption || "";
          }
        }
      }
    }

    host.querySelectorAll(".ll-schema-box").forEach((box) => {
      box.addEventListener("click", () => {
        const nid = box.getAttribute("data-table");
        inst.selectedNode = inst.selectedNode === nid ? null : nid;
        applyFlowSelection();
        drawConnectorsForInstance(inst);
      });
    });

    if (spec.id === "ingest-diag-overview") {
      const filterBtns = document.querySelectorAll("#ingest-flow-filter-bar [data-ingest-flow-filter]");
      filterBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          inst.filter = btn.getAttribute("data-ingest-flow-filter") || "all";
          inst.selectedNode = null;
          filterBtns.forEach((b) => b.classList.toggle("ll-btn-active", b === btn));
          applyFlowSelection();
          drawConnectorsForInstance(inst);
        });
      });
    }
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

    INGESTION_FLOW_BOARDS.forEach(renderFlowDiagramBoard);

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

  // ── 10. Looseleaf Hand-Drawn ScrollBar System ──
  const scrollBarInstances = [];
  let scrollBarSeq = 0;

  function hashSeedValue(seed) {
    if (typeof seed === "number" && Number.isFinite(seed)) return seed >>> 0;
    const str = String(seed || "sb-" + ++scrollBarSeq);
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function createLooseleafScrollBar(opts) {
    const container = opts.container;
    const orientation = opts.orientation === "horizontal" ? "horizontal" : "vertical";
    const isHoriz = orientation === "horizontal";
    const isWindow = Boolean(opts.isWindow);
    const seedNum = hashSeedValue(opts.seed || (container && (container.id || container.getAttribute("data-seed"))) || ("ll-sb-" + ++scrollBarSeq));

    const barEl = document.createElement("div");
    barEl.className = "ll-scrollbar" + (opts.extraClass ? " " + opts.extraClass : "");
    barEl.setAttribute("data-orientation", orientation);
    barEl.setAttribute("data-seed", String(seedNum));
    barEl.setAttribute("role", "scrollbar");
    barEl.setAttribute("aria-orientation", orientation);
    barEl.setAttribute("aria-valuemin", "0");
    barEl.setAttribute("aria-valuemax", "100");
    barEl.setAttribute("aria-valuenow", "0");
    barEl.hidden = true;

    const gutterSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    gutterSvg.classList.add("ll-sb-gutter");
    gutterSvg.setAttribute("aria-hidden", "true");

    const thumbEl = document.createElement("div");
    thumbEl.className = "ll-sb-thumb";
    const thumbSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    thumbSvg.classList.add("ll-sb-thumb-svg");
    thumbSvg.setAttribute("aria-hidden", "true");
    thumbEl.appendChild(thumbSvg);

    barEl.appendChild(gutterSvg);
    barEl.appendChild(thumbEl);

    if (opts.mountFn) {
      opts.mountFn(barEl);
    }

    let lastTrackLen = -1;
    let lastThumbLen = -1;
    let curTrackLen = 0;
    let curThumbLen = 28;
    let curMaxScroll = 0;
    let curMaxPos = 0;

    function getMetrics() {
      if (isWindow) {
        const doc = document.documentElement;
        return {
          clientSize: window.innerHeight,
          scrollSize: Math.max(doc.scrollHeight, document.body ? document.body.scrollHeight : 0),
          scrollPos: window.scrollY || doc.scrollTop || 0,
        };
      }
      if (isHoriz) {
        return {
          clientSize: container.clientWidth,
          scrollSize: container.scrollWidth,
          scrollPos: container.scrollLeft,
        };
      }
      return {
        clientSize: container.clientHeight,
        scrollSize: container.scrollHeight,
        scrollPos: container.scrollTop,
      };
    }

    function applyScrollOffset(targetPos) {
      const clamped = Math.max(0, Math.min(curMaxScroll, targetPos));
      if (isWindow) {
        window.scrollTo({ top: clamped, behavior: "instant" });
      } else if (isHoriz) {
        container.scrollLeft = clamped;
      } else {
        container.scrollTop = clamped;
      }
    }

    function drawGutter(trackLen) {
      if (Math.abs(trackLen - lastTrackLen) < 1) return;
      lastTrackLen = trackLen;
      const rng = mulberry32(seedNum);
      const j = (lim) => (rng() - 0.5) * lim;
      const w = isHoriz ? trackLen : 16;
      const h = isHoriz ? 16 : trackLen;
      gutterSvg.setAttribute("viewBox", `0 0 ${w} ${h}`);

      if (isHoriz) {
        const m = w / 2;
        gutterSvg.innerHTML =
          `<rect class="ll-sb-slot" x="2" y="4" width="${Math.max(4, w - 4)}" height="8" rx="4" />` +
          `<path class="ll-sb-rail" d="M 3 ${(4.2 + j(0.7)).toFixed(1)} Q ${(m + j(2)).toFixed(1)} ${(3.8 + j(0.9)).toFixed(1)} ${(w - 3).toFixed(1)} ${(4.3 + j(0.7)).toFixed(1)}" />` +
          `<path class="ll-sb-rail" d="M 3 ${(11.8 + j(0.7)).toFixed(1)} Q ${(m + j(2)).toFixed(1)} ${(12.1 + j(0.9)).toFixed(1)} ${(w - 3).toFixed(1)} ${(11.6 + j(0.7)).toFixed(1)}" />`;
      } else {
        const m = h / 2;
        gutterSvg.innerHTML =
          `<rect class="ll-sb-slot" x="4" y="2" width="8" height="${Math.max(4, h - 4)}" rx="4" />` +
          `<path class="ll-sb-rail" d="M ${(4.2 + j(0.7)).toFixed(1)} 3 Q ${(3.8 + j(0.9)).toFixed(1)} ${(m + j(2)).toFixed(1)} ${(4.3 + j(0.7)).toFixed(1)} ${(h - 3).toFixed(1)}" />` +
          `<path class="ll-sb-rail" d="M ${(11.8 + j(0.7)).toFixed(1)} 3 Q ${(12.1 + j(0.9)).toFixed(1)} ${(m + j(2)).toFixed(1)} ${(11.6 + j(0.7)).toFixed(1)} ${(h - 3).toFixed(1)}" />`;
      }
    }

    function drawThumb(thumbLen) {
      if (Math.abs(thumbLen - lastThumbLen) < 1) return;
      lastThumbLen = thumbLen;
      const rng = mulberry32((seedNum + 31) >>> 0);
      const j = (lim) => (rng() - 0.5) * lim;
      const w = isHoriz ? thumbLen : 16;
      const h = isHoriz ? 16 : thumbLen;
      thumbEl.style.width = `${w}px`;
      thumbEl.style.height = `${h}px`;
      thumbSvg.setAttribute("viewBox", `0 0 ${w} ${h}`);

      const x1 = 1.5, y1 = 1.8, x2 = w - 1.5, y2 = h - 1.8;
      const mx = w / 2, my = h / 2;
      const outline = [
        `M ${(x1 + j(0.7)).toFixed(1)} ${(y1 + j(0.6)).toFixed(1)}`,
        `Q ${(mx + j(1.2)).toFixed(1)} ${(y1 + j(0.7)).toFixed(1)} ${(x2 + j(0.7)).toFixed(1)} ${(y1 + j(0.6)).toFixed(1)}`,
        `Q ${(x2 + j(0.7)).toFixed(1)} ${(my + j(1.2)).toFixed(1)} ${(x2 + j(0.7)).toFixed(1)} ${(y2 + j(0.6)).toFixed(1)}`,
        `Q ${(mx + j(1.2)).toFixed(1)} ${(y2 + j(0.7)).toFixed(1)} ${(x1 + j(0.7)).toFixed(1)} ${(y2 + j(0.6)).toFixed(1)}`,
        `Q ${(x1 + j(0.7)).toFixed(1)} ${(my + j(1.2)).toFixed(1)} ${(x1 + j(0.7)).toFixed(1)} ${(y1 + j(0.6)).toFixed(1)} Z`,
      ].join(" ");

      const echo = [
        `M ${(x1 + 0.6 + j(0.6)).toFixed(1)} ${(y1 + 0.5 + j(0.5)).toFixed(1)}`,
        `L ${(x2 - 0.5 + j(0.6)).toFixed(1)} ${(y1 + 0.4 + j(0.5)).toFixed(1)}`,
        `L ${(x2 - 0.4 + j(0.6)).toFixed(1)} ${(y2 - 0.5 + j(0.5)).toFixed(1)}`,
        `L ${(x1 + 0.5 + j(0.6)).toFixed(1)} ${(y2 - 0.4 + j(0.5)).toFixed(1)} Z`,
      ].join(" ");

      let ticks = "";
      // Exact spec: thumb over 44 px gets two short cross-strokes at its middle
      if (thumbLen > 44) {
        if (isHoriz) {
          const mid = w / 2;
          ticks =
            `<path class="ll-sb-thumb-ticks" d="M ${(mid - 3 + j(0.4)).toFixed(1)} 4.6 L ${(mid - 3 + j(0.5)).toFixed(1)} 11.4" />` +
            `<path class="ll-sb-thumb-ticks" d="M ${(mid + 3 + j(0.4)).toFixed(1)} 4.6 L ${(mid + 3 + j(0.5)).toFixed(1)} 11.4" />`;
        } else {
          const mid = h / 2;
          ticks =
            `<path class="ll-sb-thumb-ticks" d="M 4.6 ${(mid - 3 + j(0.4)).toFixed(1)} L 11.4 ${(mid - 3 + j(0.5)).toFixed(1)}" />` +
            `<path class="ll-sb-thumb-ticks" d="M 4.6 ${(mid + 3 + j(0.4)).toFixed(1)} L 11.4 ${(mid + 3 + j(0.5)).toFixed(1)}" />`;
        }
      }

      thumbSvg.innerHTML =
        `<path class="ll-sb-thumb-bg" d="${outline}" />` +
        `<path class="ll-sb-thumb-echo" d="${echo}" />` +
        ticks;
    }

    function updatePositionOnly() {
      if (barEl.hidden || curMaxPos <= 0 || curMaxScroll <= 0) return;
      const { scrollPos } = getMetrics();
      const ratio = Math.max(0, Math.min(1, scrollPos / curMaxScroll));
      const thumbPos = ratio * curMaxPos;
      thumbEl.style.transform = isHoriz
        ? `translate3d(${thumbPos.toFixed(1)}px, 0, 0)`
        : `translate3d(0, ${thumbPos.toFixed(1)}px, 0)`;
      barEl.setAttribute("aria-valuenow", String(Math.round(ratio * 100)));
    }

    function syncLayout() {
      if (!isWindow && container.offsetParent === null) {
        barEl.hidden = true;
        return;
      }
      const { clientSize, scrollSize } = getMetrics();
      const needsScroll = scrollSize > clientSize + 2 && clientSize > 20;
      if (!needsScroll) {
        barEl.hidden = true;
        return;
      }

      barEl.hidden = false;
      const rect = barEl.getBoundingClientRect();
      const trackLen = Math.round(isHoriz ? rect.width : rect.height);
      if (trackLen < 32) {
        barEl.hidden = true;
        return;
      }

      curTrackLen = trackLen;
      curMaxScroll = Math.max(1, scrollSize - clientSize);
      curThumbLen = Math.max(28, Math.min(trackLen - 8, Math.round((clientSize / scrollSize) * trackLen)));
      curMaxPos = Math.max(1, trackLen - curThumbLen);

      drawGutter(trackLen);
      drawThumb(curThumbLen);
      updatePositionOnly();
    }

    // Smooth pointer dragging on thumb (mouse, pen, touch)
    thumbEl.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      e.stopPropagation();
      e.preventDefault();
      thumbEl.classList.add("is-dragging");
      thumbEl.setPointerCapture(e.pointerId);

      const startCoord = isHoriz ? e.clientX : e.clientY;
      const startScroll = getMetrics().scrollPos;

      function onMove(ev) {
        const curCoord = isHoriz ? ev.clientX : ev.clientY;
        const deltaPx = curCoord - startCoord;
        if (curMaxPos > 0) {
          applyScrollOffset(startScroll + (deltaPx / curMaxPos) * curMaxScroll);
        }
      }

      function onUp(ev) {
        thumbEl.classList.remove("is-dragging");
        try {
          thumbEl.releasePointerCapture(ev.pointerId);
        } catch (_) {}
        thumbEl.removeEventListener("pointermove", onMove);
        thumbEl.removeEventListener("pointerup", onUp);
        thumbEl.removeEventListener("pointercancel", onUp);
      }

      thumbEl.addEventListener("pointermove", onMove);
      thumbEl.addEventListener("pointerup", onUp);
      thumbEl.addEventListener("pointercancel", onUp);
    });

    // Click along gutter track jumps thumb center to pointer coordinate
    barEl.addEventListener("pointerdown", (e) => {
      if (e.target === thumbEl || thumbEl.contains(e.target)) return;
      if (e.button !== 0 && e.pointerType === "mouse") return;
      const rect = barEl.getBoundingClientRect();
      const clickPx = isHoriz ? e.clientX - rect.left : e.clientY - rect.top;
      const targetPos = ((clickPx - curThumbLen / 2) / Math.max(1, curMaxPos)) * curMaxScroll;
      applyScrollOffset(targetPos);
    });

    const scrollTarget = isWindow ? window : container;
    scrollTarget.addEventListener("scroll", updatePositionOnly, { passive: true });

    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(() => requestAnimationFrame(syncLayout));
      if (isWindow) {
        ro.observe(document.documentElement);
        ro.observe(document.body);
      } else {
        ro.observe(container);
        if (container.firstElementChild) ro.observe(container.firstElementChild);
      }
    }

    const inst = { syncLayout };
    scrollBarInstances.push(inst);
    syncLayout();
    return inst;
  }

  function refreshAllScrollBars() {
    scrollBarInstances.forEach((inst) => inst.syncLayout());
  }

  function initScrollBars() {
    scrollBarInstances.length = 0;

    // 1. Page root vertical scrollbar
    createLooseleafScrollBar({
      container: document.documentElement,
      orientation: "vertical",
      seed: "page-root-v",
      isWindow: true,
      extraClass: "ll-sb-page",
      mountFn: (barEl) => document.body.appendChild(barEl),
    });

    // 2. Scrollable ledger tables (.ll-table-scroll inside .ll-table-wrap) -> Vertical + Horizontal inside card
    document.querySelectorAll(".ll-table-scroll").forEach((scroller, idx) => {
      scroller.classList.add("ll-sb-viewport");
      const wrap = scroller.closest(".ll-table-wrap");
      if (wrap) {
        wrap.classList.add("ll-sb-table-grid");
        createLooseleafScrollBar({
          container: scroller,
          orientation: "vertical",
          seed: `tbl-scroll-v-${idx + 1}`,
          mountFn: (barEl) => wrap.appendChild(barEl),
        });
        createLooseleafScrollBar({
          container: scroller,
          orientation: "horizontal",
          seed: `tbl-scroll-h-${idx + 1}`,
          mountFn: (barEl) => wrap.appendChild(barEl),
        });
      }
    });

    // 3. Schema & flow canvases -> Horizontal scrollbar tucked neatly under canvas
    document.querySelectorAll(".ll-schema-canvas").forEach((canvas, idx) => {
      canvas.classList.add("ll-sb-viewport");
      createLooseleafScrollBar({
        container: canvas,
        orientation: "horizontal",
        seed: canvas.id || `schema-h-${idx + 1}`,
        extraClass: "ll-sb-under",
        mountFn: (barEl) => canvas.insertAdjacentElement("afterend", barEl),
      });
    });

    // 4. Standalone horizontal tables (.ll-table-wrap without inner .ll-table-scroll)
    document.querySelectorAll(".ll-table-wrap").forEach((wrap, idx) => {
      if (wrap.querySelector(".ll-table-scroll")) return;
      wrap.classList.add("ll-sb-viewport");
      const shell = document.createElement("div");
      shell.className = "ll-sb-shell";
      if (wrap.style.marginBottom) {
        shell.style.marginBottom = wrap.style.marginBottom;
        wrap.style.marginBottom = "";
      }
      wrap.parentNode.insertBefore(shell, wrap);
      shell.appendChild(wrap);
      createLooseleafScrollBar({
        container: wrap,
        orientation: "horizontal",
        seed: wrap.getAttribute("data-seed") || `tbl-wrap-h-${idx + 1}`,
        mountFn: (barEl) => shell.appendChild(barEl),
      });
    });

    // 5. Code/JSON & directory tree boxes (.ll-json-box, .ll-tree-box)
    document.querySelectorAll(".ll-json-box, .ll-tree-box").forEach((pre, idx) => {
      pre.classList.add("ll-sb-viewport");
      const shell = document.createElement("div");
      shell.className = "ll-sb-shell";
      if (pre.style.marginBottom) {
        shell.style.marginBottom = pre.style.marginBottom;
      } else {
        shell.style.margin = "0.35rem 0";
      }
      pre.style.margin = "0";
      pre.parentNode.insertBefore(shell, pre);
      shell.appendChild(pre);
      createLooseleafScrollBar({
        container: pre,
        orientation: "horizontal",
        seed: `pre-h-${idx + 1}`,
        mountFn: (barEl) => shell.appendChild(barEl),
      });
    });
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
    initScrollBars();
    setView("projects");
    window.addEventListener("resize", () =>
      requestAnimationFrame(() => {
        renderSketchBorders();
        renderAllErDiagrams();
        refreshAllScrollBars();
      })
    );
    window.addEventListener("orientationchange", () =>
      setTimeout(() => {
        renderSketchBorders();
        renderAllErDiagrams();
        refreshAllScrollBars();
      }, 120)
    );
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() =>
        requestAnimationFrame(() => {
          renderSketchBorders();
          renderAllErDiagrams();
          refreshAllScrollBars();
        })
      );
    }
  });
})();
