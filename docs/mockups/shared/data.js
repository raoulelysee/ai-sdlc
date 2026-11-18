// Sample data and small SVG chart helpers shared by the mockups.
// Static mockups only: the real app gets this from GET /api/dashboard.
(function () {
  const TODAY = new Date(2026, 10, 18); // 18 Nov 2026

  const months = ["Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"];
  const revenueWon = [62400, 48500, 91200, 70300, 55800, 104600, 83900, 46200, 97500, 112300, 74500, 86500];
  const dealsWon = [3, 2, 4, 3, 2, 5, 4, 2, 4, 5, 3, 4];
  const dealsLost = [2, 3, 2, 4, 3, 2, 3, 4, 2, 2, 3, 1];

  const stages = [
    { key: "new", name: "New", prob: 10, count: 11, value: 412000, color: "#05A87E", ui: "#06D6A0", uiInk: "#073B4C" },
    { key: "qualified", name: "Qualified", prob: 25, count: 9, value: 356500, color: "#D99A1A", ui: "#FFC145", uiInk: "#073B4C" },
    { key: "proposal", name: "Proposal", prob: 50, count: 8, value: 291000, color: "#E0603A", ui: "#F78C6B", uiInk: "#073B4C" },
    { key: "negotiation", name: "Negotiation", prob: 75, count: 6, value: 187500, color: "#118AB2", ui: "#118AB2", uiInk: "#FFFFFF" },
    { key: "won", name: "Won", prob: 100, count: 41, value: sum(revenueWon), color: "#04785A", ui: "#04785A", uiInk: "#FFFFFF", closed: true },
    { key: "lost", name: "Lost", prob: 0, count: 31, value: 702500, color: "#8AA3AB", ui: "#C5D1D5", uiInk: "#073B4C", closed: true },
  ];
  stages.forEach(s => { s.expected = Math.round(s.value * s.prob / 100); });
  const open = stages.filter(s => !s.closed);
  const openTotals = {
    count: sum(open.map(s => s.count)),
    value: sum(open.map(s => s.value)),
    expected: sum(open.map(s => s.expected)),
    late: 6,
  };

  // [name, organization, contact, value, close date (yyyy-mm-dd)]
  const cards = {
    new: [
      ["Enterprise licence", "Northgate Insurance", "Samuel Okoro", 120000, "2027-03-20"],
      ["Platform subscription, 50 seats", "Halvorsen Logistics", "Mara Lind", 48000, "2027-02-12"],
      ["Data migration consulting", "Brightwater Health", "Owen Pratt", 22500, "2027-01-30"],
      ["Onboarding workshop", "Tidewell Foods", "Lena Fischer", 8500, "2026-11-10"],
      ["Analytics add-on", "Copperleaf Retail", "Ines Duarte", 15000, "2027-03-05"],
      ["Support renewal", "Pinecrest Schools", "Ravi Menon", 12000, "2027-01-15"],
    ],
    qualified: [
      ["Reporting suite, 120 seats", "Larkspur Media", "Tom Becker", 64000, "2027-01-22"],
      ["Workflow automation pilot", "Acme Corp", "Priya Shah", 36000, "2026-12-18"],
      ["Security review", "Ironbridge Manufacturing", "Hana Sato", 18500, "2026-11-04"],
      ["CRM integration", "Bluefin Travel", "Diego Alvarez", 27000, "2027-02-03"],
      ["Platform subscription, 20 seats", "Meridian Dental", "Claire Dubois", 19500, "2026-12-30"],
    ],
    proposal: [
      ["Northwind expansion", "Northwind Traders", "Dana Ruiz", 95000, "2026-12-12"],
      ["Data warehouse build", "Kestrel Freight", "Emma Walsh", 72000, "2027-01-09"],
      ["Process redesign", "Silverline Bank", "Arjun Patel", 58000, "2026-12-05"],
      ["Training programme", "Evergreen Energy", "Noah Kim", 14000, "2026-11-12"],
    ],
    negotiation: [
      ["Multi-year licence", "Summit Healthcare", "Grace Liu", 142000, "2026-11-28"],
      ["Consulting retainer", "Oakridge Legal", "Felix Moreau", 30000, "2026-12-01"],
      ["Platform rollout, phase 2", "Acme Corp", "Priya Shah", 15500, "2026-11-15"],
    ],
    won: [
      ["Annual renewal", "Harbor Analytics", "Jonas Berg", 42000, "2026-11-14"],
      ["Integration package", "Tidewell Foods", "Lena Fischer", 23000, "2026-11-06"],
      ["Platform subscription", "Copperleaf Retail", "Ines Duarte", 21500, "2026-11-03"],
    ],
    lost: [
      ["Migration project", "Granite Systems", "Paul Novak", 38000, "2026-11-09"],
      ["Pilot licence", "Bluefin Travel", "Diego Alvarez", 9500, "2026-10-28"],
    ],
  };

  const followUps = {
    overdue: [
      ["Call back about seat count", "Dana Ruiz · Northwind Traders", "2026-11-03"],
      ["Send revised quote", "Security review · Ironbridge", "2026-11-09"],
      ["Chase signed order form", "Platform rollout, phase 2", "2026-11-12"],
      ["Book onboarding date", "Lena Fischer · Tidewell Foods", "2026-11-14"],
      ["Confirm budget owner", "Hana Sato · Ironbridge", "2026-11-17"],
    ],
    upcoming: [
      ["Send proposal", "Data warehouse build · Kestrel", "2026-11-19"],
      ["Demo for finance team", "Grace Liu · Summit Healthcare", "2026-11-20"],
      ["Follow up on pilot results", "Workflow automation pilot", "2026-11-21"],
      ["Introductory call", "Samuel Okoro · Northgate", "2026-11-23"],
      ["Review contract redlines", "Multi-year licence", "2026-11-24"],
      ["Check in after webinar", "Ines Duarte · Copperleaf", "2026-11-24"],
      ["Send case study", "Tom Becker · Larkspur Media", "2026-11-25"],
      ["Quarterly review", "Jonas Berg · Harbor Analytics", "2026-11-25"],
    ],
  };

  // [type, text, link, when]
  const activity = [
    ["stage", "Moved from Proposal to Negotiation", "Multi-year licence · Summit Healthcare", "2 hours ago", "negotiation"],
    ["call", "Talked through pricing tiers, wants a 3-year option", "Grace Liu · Summit Healthcare", "3 hours ago"],
    ["email", "Sent the security questionnaire answers", "Hana Sato · Ironbridge", "Yesterday"],
    ["stage", "Moved from Negotiation to Won", "Annual renewal · Harbor Analytics", "4 days ago", "won"],
    ["note", "Champion is moving teams in January, find a second contact", "Northwind expansion", "5 days ago"],
    ["call", "Discovery call, 50 seats to start", "Mara Lind · Halvorsen Logistics", "6 days ago"],
    ["stage", "Moved from New to Qualified", "Reporting suite · Larkspur Media", "7 days ago", "qualified"],
    ["stage", "Moved from Negotiation to Lost", "Migration project · Granite Systems", "9 days ago", "lost"],
  ];

  function sum(a) { return a.reduce((x, y) => x + y, 0); }

  function usd(n) { return "$" + Math.round(n).toLocaleString("en-US"); }
  function usdShort(n) {
    if (n >= 1e6) return "$" + (n / 1e6).toFixed(n >= 1e7 ? 1 : 2).replace(/\.?0+$/, "") + "M";
    if (n >= 1e3) return "$" + (n / 1e3).toFixed(n >= 1e5 ? 0 : 1).replace(/\.0$/, "") + "k";
    return "$" + n;
  }
  function parse(d) { const [y, m, dd] = d.split("-").map(Number); return new Date(y, m - 1, dd); }
  function isLate(stageKey, d) { return !["won", "lost"].includes(stageKey) && parse(d) < TODAY; }
  function shortDate(d) { return parse(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" }); }

  function niceMax(v, steps) {
    const raw = v / steps;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const n = [1, 2, 2.5, 5, 10].find(m => m * mag >= raw);
    return n * mag * steps;
  }

  // Catmull-Rom to cubic Bezier, tension 0.5
  function smooth(pts) {
    let d = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ` C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p2[0]},${p2[1]}`;
    }
    return d;
  }

  let gid = 0;
  function frame(o, max, fmt, ticks) {
    const { width: W, height: H } = o;
    const L = 52, R = 16, T = 20, B = 30;
    const iw = W - L - R, ih = H - T - B;
    let grid = "";
    for (let i = 0; i <= ticks; i++) {
      const v = max * i / ticks, y = T + ih - ih * i / ticks;
      grid += `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" stroke="rgba(7,59,76,${i === 0 ? 0.2 : 0.08})"/>`;
      grid += `<text x="${L - 10}" y="${y + 4}" text-anchor="end" class="ax">${fmt(v)}</text>`;
    }
    return { L, R, T, B, iw, ih, grid };
  }

  function lineChart(o) {
    const v = o.values, n = v.length, ticks = 4;
    const max = niceMax(Math.max(...v), ticks);
    const f = frame(o, max, usdShort, ticks);
    const step = f.iw / (n - 1);
    const pts = v.map((y, i) => [f.L + i * step, f.T + f.ih - f.ih * y / max]);
    const solid = pts.slice(0, n - 1), last = pts[n - 1], prev = pts[n - 2];
    const id = "g" + (++gid);
    const base = f.T + f.ih;
    const area = smooth(solid) + ` L${last[0]},${last[1]} L${last[0]},${base} L${pts[0][0]},${base} Z`;
    let x = "";
    o.labels.forEach((m, i) => { x += `<text x="${f.L + i * step}" y="${o.height - 8}" text-anchor="middle" class="ax">${m}</text>`; });
    let tip = "";
    if (o.tipIndex != null) {
      const p = pts[o.tipIndex];
      tip = `<line x1="${p[0]}" x2="${p[0]}" y1="${f.T}" y2="${base}" stroke="#073B4C" stroke-opacity=".25" stroke-dasharray="3 3"/>
        <circle cx="${p[0]}" cy="${p[1]}" r="5" fill="${o.color}" stroke="#fff" stroke-width="2"/>`;
    }
    return `<svg viewBox="0 0 ${o.width} ${o.height}" width="100%" role="img" aria-label="${o.label || "Line chart"}">
      <defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stop-color="#06D6A0" stop-opacity=".22"/><stop offset="1" stop-color="#06D6A0" stop-opacity="0"/></linearGradient></defs>
      ${f.grid}
      <path d="${area}" fill="url(#${id})"/>
      <path d="${smooth(solid)}" fill="none" stroke="${o.color}" stroke-width="2.25" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="M${prev[0]},${prev[1]} L${last[0]},${last[1]}" fill="none" stroke="${o.color}" stroke-width="2.25" stroke-dasharray="4 4" stroke-linecap="round"/>
      <circle cx="${last[0]}" cy="${last[1]}" r="5" fill="${o.color}" stroke="#fff" stroke-width="2"/>
      <text x="${last[0] + 4}" y="${last[1] - 16}" text-anchor="end" class="dl">${usdShort(v[n - 1])} so far</text>
      ${tip}${x}
    </svg>`;
  }

  function barChart(o) {
    const v = o.values, n = v.length, ticks = o.ticks || 3;
    const max = Math.max(ticks, Math.ceil(Math.max(...v) / ticks) * ticks);
    const f = frame(o, max, t => String(Math.round(t)), ticks);
    const band = f.iw / n, bw = Math.min(band * (o.barRatio || 0.56), 34);
    let bars = "", x = "";
    v.forEach((y, i) => {
      const h = f.ih * y / max, bx = f.L + i * band + (band - bw) / 2, by = f.T + f.ih - h, r = Math.min(4, h);
      const cur = i === n - 1;
      bars += `<path d="M${bx},${by + h} V${by + r} Q${bx},${by} ${bx + r},${by} H${bx + bw - r} Q${bx + bw},${by} ${bx + bw},${by + r} V${by + h} Z"
        fill="${cur ? (o.currentColor || "#06D6A0") : o.color}" ${cur ? 'fill-opacity=".55"' : ""}/>`;
      x += `<text x="${bx + bw / 2}" y="${o.height - 8}" text-anchor="middle" class="ax">${o.labels[i]}</text>`;
      if (o.valueLabels) bars += `<text x="${bx + bw / 2}" y="${by - 6}" text-anchor="middle" class="ax">${y}</text>`;
    });
    return `<svg viewBox="0 0 ${o.width} ${o.height}" width="100%" role="img" aria-label="${o.label || "Bar chart"}">${f.grid}${bars}${x}</svg>`;
  }

  // Lucide-style outline icons (paths drawn for these mockups).
  const P = {
    dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    org: '<path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16"/><path d="M16 9h2a2 2 0 0 1 2 2v10"/><path d="M8 7h4M8 11h4M8 15h4M3 21h18"/>',
    contacts: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18.5 14.5a6.5 6.5 0 0 1 3 5.5"/>',
    deals: '<path d="M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
    pipeline: '<rect x="3" y="3" width="5" height="18" rx="1.5"/><rect x="10" y="3" width="5" height="12" rx="1.5"/><rect x="17" y="3" width="4" height="7" rx="1.5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    call: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
    email: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
    note: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
    stage: '<path d="M7 4 3 8l4 4"/><path d="M3 8h14"/><path d="m17 20 4-4-4-4"/><path d="M21 16H7"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    alert: '<path d="m10.3 3.9-8.2 14a2 2 0 0 0 1.7 3h16.4a2 2 0 0 0 1.7-3l-8.2-14a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    up: '<path d="m6 15 6-6 6 6"/>',
    filter: '<path d="M3 5h18M6 12h12M10 19h4"/>',
    calendar: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    more: '<circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>',
    grip: '<circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/>',
  };
  const icon = (n, cls = "") => `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
  const nav = [
    ["dashboard", "Dashboard"], ["org", "Organizations"], ["contacts", "Contacts"], ["deals", "Deals"], ["pipeline", "Pipeline"],
  ];

  window.ACC = {
    icon, nav,
    TODAY, months, revenueWon, dealsWon, dealsLost, stages, open, openTotals, cards, followUps, activity,
    sum, usd, usdShort, isLate, shortDate, lineChart, barChart,
    stage: k => stages.find(s => s.key === k),
    winRate: Math.round(100 * sum(dealsWon) / (sum(dealsWon) + sum(dealsLost))),
  };
})();
