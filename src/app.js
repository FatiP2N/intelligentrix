/* ===== Published site configuration =====
   Set your Worker URL here so that every visitor uses it. Most settings can also be changed in site.json. */
const SITE_CONFIG = {
  workerUrl: "https://biblioscope.fatima-belmehdi.workers.dev", openAlexViaWorker: true, defaultLang: "fr",
  siteName: "Intelligentrix", siteNameAccent: "trix",   // site name; the accent part is shown in the main color
  about: { name: "", contact: "" }   // shown at the bottom of the About page when filled in
};

(() => {
"use strict";
const $ = id => document.getElementById(id);
const CUR_YEAR = new Date().getFullYear();
$("y2").value = CUR_YEAR; $("py2").value = CUR_YEAR;

/* ---------- local storage ---------- */
const store = {
  get(k, d = "") { try { const v = localStorage.getItem("bs_" + k); return v === null ? d : v; } catch { return d; } },
  set(k, v) { try { localStorage.setItem("bs_" + k, v); } catch {} }
};
const cfg = {
  get key() { return store.get("oaKey"); },
  get worker() { return (store.get("worker") || SITE_CONFIG.workerUrl || "").replace(/\/+$/, ""); },
  get viaWorker() { return store.get("viaWorker", SITE_CONFIG.openAlexViaWorker ? "1" : "0") === "1"; }
};

/* ---------- last good answers ----------
   Each source's last successful answers are kept in this browser. When a source stops responding,
   the site shows them with their date instead of an empty chart. */
const LG = {
  read(ns) { try { return JSON.parse(localStorage.getItem("bs_lg_" + ns) || "{}") || {}; } catch { return {}; } },
  write(ns, c) {
    for (let i = 0; i < 4; i++) {
      try { localStorage.setItem("bs_lg_" + ns, JSON.stringify(c)); return; }
      catch { const ks = Object.keys(c).sort((a, b) => c[a].t - c[b].t); if (!ks.length) return; ks.slice(0, Math.max(1, Math.ceil(ks.length / 2))).forEach(k => delete c[k]); }
    }
  },
  set(ns, key, d, max = 8) {
    const c = LG.read(ns); c[key] = { t: Date.now(), d };
    Object.keys(c).sort((a, b) => c[b].t - c[a].t).slice(max).forEach(k => delete c[k]);
    LG.write(ns, c);
  },
  get(ns, key, near) {
    const c = LG.read(ns); if (c[key]) return c[key];
    const ks = Object.keys(c).filter(k => !near || near(k)).sort((a, b) => c[b].t - c[a].t);
    return ks.length ? c[ks[0]] : null;
  }
};
const fmtWhen = ts => new Date(ts).toLocaleString(LANG === "fr" ? "fr-FR" : "en-GB", { dateStyle: "long", timeStyle: "short" });

/* ---------- language ---------- */
let LANG = (() => {
  const s = store.get("lang", "");
  if (s === "fr" || s === "en") return s;
  return SITE_CONFIG.defaultLang || ((navigator.language || "fr").toLowerCase().startsWith("fr") ? "fr" : "en");
})();
function t(key, vars) {
  let s = (I18N[LANG] && I18N[LANG][key]) ?? I18N.fr[key] ?? key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? "");
  return s;
}
const LOC = () => LANG === "fr" ? "fr-FR" : "en-GB";
let nf = new Intl.NumberFormat(LOC());
const fmt = n => n == null || isNaN(n) ? "—" : nf.format(Math.round(n));
const fmt1 = n => n == null || isNaN(n) ? "—" : Number(n).toLocaleString(LOC(), { maximumFractionDigits: 1 });
const fmtY = n => n == null || isNaN(n) ? "—" : Number(n).toLocaleString(LOC(), { maximumFractionDigits: 1, useGrouping: false });
const pct = x => x == null || isNaN(x) ? "—" : new Intl.NumberFormat(LOC(), { style: "percent", maximumFractionDigits: 1 }).format(x);
const ordinal = n => {
  if (LANG === "fr") return `${n}<sup>${n === 1 ? "er" : "e"}</sup>`;
  const s = (n % 100 >= 11 && n % 100 <= 13) ? "th" : ({ 1: "st", 2: "nd", 3: "rd" }[n % 10] || "th");
  return `${n}<sup>${s}</sup>`;
};
const now = () => new Date().toLocaleString(LOC(), { dateStyle: "short", timeStyle: "medium" });
const esc = s => String(s ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
const norm = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[’`]/g, "'").replace(/[^a-z' &-]/g, " ").replace(/\s+/g, " ").trim();
function renderBrand() {
  const name = String(SITE_CONFIG.siteName || "Intelligentrix"), acc = String(SITE_CONFIG.siteNameAccent || "");
  const h = $("siteName");
  if (h) h.innerHTML = acc && name.endsWith(acc) && acc !== name ? esc(name.slice(0, -acc.length)) + "<span>" + esc(acc) + "</span>" : esc(name);
  document.title = name + " · " + t("site.tagline");
  const hb = document.querySelector(".brand .logo"); if (hb) { hb.title = t("tab.live"); hb.setAttribute("aria-label", name + " · " + t("tab.live")); }
  // optional logo image (site.json "logo"), shown before the name, or instead of it with "logoOnly": true
  const logo = SITE_CONFIG.logo, box = document.querySelector(".brand .logo");
  let img = document.getElementById("siteLogo");
  if (logo && box) {
    if (!img) { img = document.createElement("img"); img.id = "siteLogo"; img.className = "logo-img"; box.parentNode.insertBefore(img, box); }
    img.src = logo; img.alt = name; img.title = t("tab.live"); img.style.height = (SITE_CONFIG.logoHeight || 44) + "px";
    if (h) h.hidden = !!SITE_CONFIG.logoOnly;
    img.onerror = () => { img.remove(); if (h) h.hidden = false; };
  }
  if (SITE_CONFIG.favicon) {
    let l = document.querySelector("link[rel=icon]");
    if (!l) { l = document.createElement("link"); l.rel = "icon"; document.head.appendChild(l); }
    l.href = SITE_CONFIG.favicon;
  }
}
function applyStatic() {
  document.documentElement.lang = LANG;
  renderBrand();
  document.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-html]").forEach(el => { el.innerHTML = t(el.dataset.i18nHtml); });
  document.querySelectorAll("[data-i18n-ph]").forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
  document.querySelectorAll("[data-i18n-aria]").forEach(el => { el.setAttribute("aria-label", t(el.dataset.i18nAria)); });
  document.querySelectorAll(".lang button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.lang === LANG)));
  if (typeof drawCustomTabs === "function") try { drawCustomTabs(); } catch {}
}

/* ---------- countries ---------- */
const ISO = "AF AL DZ AS AD AO AI AG AR AM AW AU AT AZ BS BH BD BB BY BE BZ BJ BM BT BO BA BW BR BN BG BF BI CV KH CM CA KY CF TD CL CN CO KM CG CD CK CR CI HR CU CW CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FK FO FJ FI FR GF PF GA GM GE DE GH GI GR GL GD GP GU GT GN GW GY HT VA HN HK HU IS IN ID IR IQ IE IL IT JM JP JO KZ KE KI KP KR XK KW KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MQ MR MU YT MX FM MD MC MN ME MS MA MZ MM NA NR NP NL NC NZ NI NE NG NU MK MP NO OM PK PW PS PA PG PY PE PH PL PT PR QA RE RO RU RW KN LC VC WS SM ST SA SN RS SC SL SG SX SK SI SB SO ZA SS ES LK SD SR SE CH SY TW TJ TZ TH TL TG TO TT TN TR TM TV UG UA AE GB US UY UZ VU VE VN YE ZM ZW".split(" ");
const dn = l => { try { return new Intl.DisplayNames([l], { type: "region" }); } catch { return null; } };
const DN = { fr: dn("fr"), en: dn("en") };
const regionIn = (l, c) => { try { return DN[l] ? DN[l].of(c) : c; } catch { return c; } };
const cname = c => regionIn(LANG, c);
const enName = c => regionIn("en", c);
const unify = c => c === "EH" ? "MA" : c;
const expand = codes => codes.includes("MA") && !codes.includes("EH") ? [...codes, "EH"] : codes;
function mergeCounts(list) {
  const m = new Map();
  for (const [c, n] of list) { const k = unify(c); m.set(k, (m.get(k) || 0) + n); }
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}
const GEO_OVERRIDES = { KR:"Korea", KP:"Dem. Rep. Korea", CZ:"Czech Rep.", CD:"Dem. Rep. Congo", CG:"Congo", CI:"Côte d'Ivoire",
  BA:"Bosnia and Herz.", CF:"Central African Rep.", SS:"S. Sudan", DO:"Dominican Rep.", GQ:"Eq. Guinea", LA:"Lao PDR",
  MK:"Macedonia", SZ:"Swaziland", MM:"Myanmar", TT:"Trinidad and Tobago", PS:"Palestine", SB:"Solomon Is.",
  FK:"Falkland Is.", TR:"Turkey", US:"United States", RU:"Russia", VN:"Vietnam", BN:"Brunei", SY:"Syria", IR:"Iran",
  BO:"Bolivia", VE:"Venezuela", TZ:"Tanzania", MD:"Moldova", TL:"Timor-Leste", GB:"United Kingdom", MA:"Morocco", EH:"Morocco" };
const geoName = c => GEO_OVERRIDES[c] || enName(c);
const GEO2ISO = {}; ISO.forEach(c => { GEO2ISO[geoName(c)] = c; });
const NAME2ISO = {};
ISO.forEach(c => { NAME2ISO[norm(regionIn("fr", c))] = c; NAME2ISO[norm(regionIn("en", c))] = c; });
Object.assign(NAME2ISO, {
  "usa":"US","u s a":"US","united states of america":"US","peoples r china":"CN","people's republic of china":"CN","pr china":"CN","p r china":"CN",
  "england":"GB","scotland":"GB","wales":"GB","north ireland":"GB","northern ireland":"GB","uk":"GB","great britain":"GB",
  "south korea":"KR","republic of korea":"KR","korea":"KR","korea republic":"KR","russian federation":"RU","russia":"RU",
  "iran":"IR","islamic republic of iran":"IR","viet nam":"VN","vietnam":"VN","turkey":"TR","turkiye":"TR","czech republic":"CZ",
  "u arab emirates":"AE","united arab emirates":"AE","cote d'ivoire":"CI","ivory coast":"CI","cote ivoire":"CI","macedonia":"MK","north macedonia":"MK",
  "bosnia & herceg":"BA","bosnia and herzegovina":"BA","trinidad tobago":"TT","brunei darussalam":"BN","syrian arab republic":"SY",
  "taiwan":"TW","hong kong":"HK","macau":"MO","macao":"MO","western sahara":"MA","sahara occidental":"MA","morocco":"MA","maroc":"MA",
  "palestine":"PS","state of palestine":"PS","dem rep congo":"CD","democratic republic of the congo":"CD","rep congo":"CG","laos":"LA",
  "tanzania":"TZ","bolivia":"BO","venezuela":"VE","moldova":"MD","kosovo":"XK","papua n guinea":"PG","eswatini":"SZ","swaziland":"SZ",
  "myanmar":"MM","burma":"MM","cape verde":"CV","st kitts & nevi":"KN","st lucia":"LC","st vincent":"VC","sao tome & prin":"ST",
  "cent afr republ":"CF","antigua & barbu":"AG","dominican rep":"DO","falkland island":"FK","equat guinea":"GQ","turks & caicos":"TC","br virgin isl":"VG"
});
function matchCountry(raw) {
  const x = norm(String(raw).replace(/\.$/, ""));
  if (NAME2ISO[x]) return NAME2ISO[x];
  const w = x.split(" ");
  for (let k = Math.min(4, w.length); k >= 1; k--) { const tail = w.slice(-k).join(" "); if (tail.length > 2 && NAME2ISO[tail]) return NAME2ISO[tail]; }
  return null;
}
function resolveCountryInput(v) {
  const s = String(v || "").trim(); if (!s) return null;
  if (/^[A-Za-z]{2}$/.test(s) && ISO.includes(s.toUpperCase())) return s.toUpperCase();
  return matchCountry(s);
}
function fillDatalists() {
  $("countryList").innerHTML = ISO.map(c => [c, cname(c)]).sort((a, b) => a[1].localeCompare(b[1], LANG)).map(([, n]) => `<option value="${esc(n)}"></option>`).join("");
  $("officeList").innerHTML = ["EP", "WO", "EA", "AP", "OA", "GC"].map(c => `<option value="${esc(t("off." + c))}"></option>`).join("") + $("countryList").innerHTML;
  $("clsList").innerHTML = CLS.map(r => `<option value="${esc(r[0])}" label="${esc(LANG === "fr" ? r[1] : r[2])}"></option>`).join("");
}

/* ---------- colors ---------- */
const tok = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const T = () => ({ ink: tok("--ink"), muted: tok("--muted"), line: tok("--line"), surface: tok("--surface"), paper: tok("--paper"),
  accent: tok("--accent"), accent2: tok("--accent-2"), wb: tok("--wb"), wbSoft: tok("--wb-soft"), soft: tok("--accent-soft"), ochre: tok("--ochre"), ochreSoft: tok("--ochre-soft"),
  good: tok("--good"), mono: "IBM Plex Mono, ui-monospace, monospace", body: "IBM Plex Sans, system-ui, sans-serif" });

/* ---------- state ---------- */
let DATA = null, PAT = null, MODE = "live", VIEW = "world", timer = null, inflight = 0, LAST_ROWS = [], SELECTED = [];
const charts = {};
function chart(id) {
  if (!window.echarts) return null;
  if (!charts[id]) { $(id).innerHTML = ""; charts[id] = echarts.init($(id), null, { renderer: "canvas" }); }
  return charts[id];
}
function noChart(id, msg) {
  if (charts[id]) { charts[id].dispose(); delete charts[id]; }
  $(id).innerHTML = `<div class="na">${esc(msg)}</div>`;
}
window.addEventListener("resize", () => Object.values(charts).forEach(c => c.resize()));
function setStatus(kind, txt) { $("dot").className = "dot " + kind; $("stateTxt").textContent = txt; }
/* Loading: thin bar under the header (-1 = indeterminate, 0..1 = progress, null = hidden) and a marker on each panel */
function setProgress(v) {
  const p = $("progress"); if (!p) return;
  if (v == null) { p.hidden = true; return; }
  p.hidden = false; p.classList.toggle("indet", v < 0);
  p.firstElementChild.style.width = v < 0 ? "" : Math.round(Math.min(1, Math.max(0.03, v)) * 100) + "%";
  if (v >= 0) p.setAttribute("aria-valuenow", String(Math.round(v * 100))); else p.removeAttribute("aria-valuenow");
}
function busy(el, label) {
  if (typeof el === "string") el = $(el);
  if (!el) return;
  if (label) { el.classList.add("busy"); el.dataset.busy = label; el.setAttribute("aria-busy", "true"); }
  else { el.classList.remove("busy"); delete el.dataset.busy; el.removeAttribute("aria-busy"); }
}
function pubBusy(on) { document.querySelectorAll("#pubView .panel").forEach(p => busy(p, on ? t("ld.loading") : null)); }

/* ---------- base map: Morocco + Sahara merged ---------- */
function decodeRing(str, off, scale) {
  const out = []; let px = off[0], py = off[1];
  for (let i = 0; i < str.length; i += 2) {
    let x = str.charCodeAt(i) - 64, y = str.charCodeAt(i + 1) - 64;
    x = (x >> 1) ^ (-(x & 1)); y = (y >> 1) ^ (-(y & 1));
    x += px; y += py; px = x; py = y;
    out.push([x / scale, y / scale]);
  }
  return out;
}
function decodeGeo(json) {
  if (!json.UTF8Encoding) return json;
  const scale = json.UTF8Scale == null ? 1024 : json.UTF8Scale;
  for (const f of json.features) {
    const g = f.geometry, off = g.encodeOffsets; if (!off) continue;
    if (g.type === "Polygon") g.coordinates = g.coordinates.map((r, c) => typeof r === "string" ? decodeRing(r, off[c], scale) : r);
    else if (g.type === "MultiPolygon") g.coordinates = g.coordinates.map((poly, p) => poly.map((r, c) => typeof r === "string" ? decodeRing(r, off[p][c], scale) : r));
    delete g.encodeOffsets;
  }
  json.UTF8Encoding = false;
  return json;
}
let MAPNAME = null;
function mapName() {
  if (MAPNAME !== null) return MAPNAME;
  MAPNAME = "";
  try {
    const m = echarts.getMap && echarts.getMap("world");
    if (!m) return MAPNAME;
    MAPNAME = "world";
    const src = m.geoJSON || m.geoJson || m;
    const gj = decodeGeo(JSON.parse(JSON.stringify(src)));
    const ma = gj.features.find(f => f.properties && f.properties.name === "Morocco");
    const ws = gj.features.find(f => f.properties && /^(W\.|Western) Sahara$/.test(f.properties.name));
    if (ma && ws) {
      const polys = g => g.type === "Polygon" ? [g.coordinates] : g.coordinates;
      ma.geometry = { type: "MultiPolygon", coordinates: [...polys(ma.geometry), ...polys(ws.geometry)] };
      gj.features = gj.features.filter(f => f !== ws);
    }
    echarts.registerMap("world_bs", gj);
    MAPNAME = "world_bs";
  } catch (e) { console.warn("map merge", e); }
  return MAPNAME;
}

/* ---------- OpenAlex (with a 10-minute in-memory cache) ---------- */
const CACHE = new Map();
async function getJSON(url, force) {
  const hit = CACHE.get(url);
  if (!force && hit && Date.now() - hit.t < 600000) return hit.j;
  const r = await fetch(url);
  if (r.status === 429) throw Object.assign(new Error(t("err.budget")), { fatal: true });
  if (r.status === 401 || r.status === 403) throw Object.assign(new Error(t("err.key")), { fatal: true });
  if (!r.ok) throw Object.assign(new Error(t("err.http", { src: "OpenAlex", code: r.status })), { fatal: true });
  const j = await r.json();
  const st = r.headers.get("X-Fetched-At");
  if (r.headers.get("X-Stale") && st) { try { Object.defineProperty(j, "__staleAt", { value: Date.parse(st) }); } catch {} }
  CACHE.set(url, { t: Date.now(), j }); return j;
}
function oaBase() { return cfg.viaWorker && cfg.worker ? cfg.worker + "/openalex" : "https://api.openalex.org"; }
function oaURL(path, params) {
  const u = new URL(oaBase() + path);
  Object.entries(params).forEach(([k, v]) => v !== "" && v != null && u.searchParams.set(k, v));
  if (!(cfg.viaWorker && cfg.worker) && cfg.key) u.searchParams.set("api_key", cfg.key);
  return u.toString();
}
function buildFilter(spec, s, withCountries = true) {
  const f = [];
  const clean = (spec.q || "").replace(/[,|]/g, " ").replace(/\s+/g, " ").trim();
  if (clean) f.push("title_and_abstract.search:" + clean);
  if (withCountries && spec.countries.length) f.push("authorships.countries:" + expand(spec.countries).map(c => c.toLowerCase()).join("|"));
  f.push(`publication_year:${s.y1}-${s.y2}`);
  if (s.type) f.push("type:" + s.type);
  if (s.oa) f.push("is_oa:true");
  return f.join(",");
}
const okKey = g => g.key && !/unknown/i.test(g.key);
const code = k => String(k).split("/").pop().toUpperCase();

async function fetchLive(s, force) {
  const oa = (path, params) => getJSON(oaURL(path, params), force);
  const groupsRaw = (filter, by) => oa("/works", { filter, group_by: by, per_page: 200 });
  const groups = (filter, by) => groupsRaw(filter, by).then(j => j.group_by || []);
  const main = { q: s.q, countries: s.countries };
  const filter = buildFilter(main, s);
  const cmp = (s.q2 || s.c2) ? { q: s.q2 || s.q, countries: s.c2 ? [s.c2] : s.countries } : null;
  const [years, countries, inst, sources, fields, oaStatus, top, years2, world, intl] = await Promise.all([
    groups(filter, "publication_year"),
    groups(filter, "authorships.countries"),
    groups(filter, "authorships.institutions.lineage"),
    groups(filter, "primary_location.source.id"),
    groups(filter, "primary_topic.field.id"),
    groups(filter, "open_access.oa_status"),
    oa("/works", { filter, sort: "cited_by_count:desc", per_page: 200,
      select: "id,doi,display_name,publication_year,cited_by_count,authorships,primary_location,open_access,keywords,topics" }),
    cmp ? groups(buildFilter(cmp, s), "publication_year") : Promise.resolve(null),
    s.countries.length ? groupsRaw(buildFilter(main, s, false) + ",countries_distinct_count:>0", "authorships.countries") : Promise.resolve(null),
    oa("/works", { filter: filter + ",countries_distinct_count:>1", per_page: 1, select: "id" }).then(j => j.meta.count).catch(() => null)
  ]);
  return {
    mode: "live", range: [s.y1, s.y2], selected: s.countries.slice(), main, cmp, filter, staleAt: top.__staleAt || null,
    total: top.meta ? top.meta.count : years.reduce((a, g) => a + g.count, 0),
    years: years.map(g => [Number(g.key), g.count]).filter(d => d[0]),
    years2: years2 ? years2.map(g => [Number(g.key), g.count]).filter(d => d[0]) : null,
    countries: mergeCounts(countries.filter(okKey).map(g => [code(g.key), g.count])),
    world: world ? { total: world.meta ? world.meta.count : null, list: mergeCounts((world.group_by || []).filter(okKey).map(g => [code(g.key), g.count])) } : null,
    intl,
    inst: inst.filter(okKey).slice(0, 15).map(g => [g.key_display_name, g.count]),
    sources: sources.filter(okKey).slice(0, 15).map(g => [g.key_display_name, g.count]),
    fields: fields.filter(okKey).slice(0, 12).map(g => [g.key_display_name, g.count]),
    oa: oaStatus.map(g => [g.key, g.count]),
    works: (top.results || []).map(w => ({
      title: w.display_name, year: w.publication_year, cites: w.cited_by_count || 0, doi: w.doi,
      authors: (w.authorships || []).slice(0, 3).map(a => a.author && a.author.display_name).filter(Boolean),
      more: Math.max(0, (w.authorships || []).length - 3),
      source: w.primary_location && w.primary_location.source ? w.primary_location.source.display_name : "",
      isOa: !!(w.open_access && w.open_access.is_oa), bases: null
    })),
    docs: (top.results || []).map(w => {
      const au = w.authorships || [];
      const kw = (w.keywords || []).map(k => k.display_name).filter(Boolean);
      return { year: w.publication_year,
        kw: kw.length ? kw : (w.topics || []).map(x => x.display_name).filter(Boolean),
        countries: [...new Set(au.flatMap(a => a.countries || []).map(c => unify(String(c).toUpperCase())))],
        authors: au.map(a => a.author && a.author.display_name).filter(Boolean),
        inst: [...new Set(au.flatMap(a => (a.institutions || []).map(i => i.display_name)).filter(Boolean))] };
    })
  };
}
function describe(spec) {
  const what = spec.q ? t("d.q", { q: spec.q }) : t("d.all");
  const where = spec.countries.length ? spec.countries.map(cname).join(" + ") : t("d.world");
  return `${what} · ${where}`;
}

/* ---------- example data ---------- */
function seeded(str) {
  let h = 2166136261; for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  let seed = h >>> 0; return () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
}
const L = i => String.fromCharCode(65 + i);
function demoData(s) {
  const rnd = seeded(s.q + s.q2 + s.countries.join("") + s.c2);
  const scaleAll = s.countries.length ? 0.06 : 1, broad = s.q ? 1 : 40;
  const main = { q: s.q, countries: s.countries };
  const cmp = (s.q2 || s.c2) ? { q: s.q2 || s.q, countries: s.c2 ? [s.c2] : s.countries } : null;
  const years = [], years2 = [];
  for (let y = s.y1; y <= s.y2; y++) {
    const x = (y - s.y1) / Math.max(1, s.y2 - s.y1);
    let v = broad * scaleAll * 9000 / (1 + Math.exp(-9 * (x - 0.6))) * (0.9 + rnd() * 0.2);
    if (y === CUR_YEAR) v *= 0.82;
    years.push([y, Math.round(v + 20)]);
    if (cmp) { let w = broad * scaleAll * 3800 / (1 + Math.exp(-6 * (x - 0.45))) * (0.9 + rnd() * 0.2); if (y === CUR_YEAR) w *= 0.82; years2.push([y, Math.round(w + 15)]); }
  }
  const total = years.reduce((a, d) => a + d[1], 0);
  const cw = [["CN",.38],["US",.14],["KR",.07],["IN",.065],["JP",.05],["DE",.045],["GB",.04],["SA",.03],["IT",.028],["AU",.027],["CH",.025],["ES",.022],["FR",.021],["CA",.02],["TW",.019],["SG",.016],["IR",.015],["NL",.014],["SE",.012],["PK",.011],["BR",.01],["MY",.009],["EG",.008],["TR",.008],["PL",.007],["BE",.006],["DK",.006],["RU",.006],["MX",.005],["ZA",.004],["MA",.004],["DZ",.003],["TN",.003],["NG",.003],["AR",.002],["CL",.002]];
  const worldTotal = s.countries.length ? Math.round(total / scaleAll) : total;
  const worldList = cw.map(([c, w]) => [c, Math.round(worldTotal * w * (0.85 + rnd() * 0.3))]).sort((a, b) => b[1] - a[1]);
  let countries = worldList;
  if (s.countries.length) {
    countries = [...s.countries.map(c => [c, total]), ...worldList.filter(([c]) => !s.countries.includes(c)).map(([c, n]) => [c, Math.round(total * 0.25 * n / worldList[0][1] * (0.5 + rnd()))])].sort((a, b) => b[1] - a[1]);
    s.countries.forEach(c => { if (!worldList.some(r => r[0] === c)) worldList.push([c, total]); });
    worldList.sort((a, b) => b[1] - a[1]);
  }
  const scale = arr => arr.map((n, i) => [n, Math.round(total * (0.02 / (1 + i * 0.25)) * (0.85 + rnd() * 0.3))]).sort((a, b) => b[1] - a[1]);
  const pYears = years.map(([y, v]) => [y, Math.round(v * 0.18 * (0.8 + rnd() * 0.4))]);
  return {
    d: { mode: "demo", range: [s.y1, s.y2], selected: s.countries.slice(), main, cmp,
      total, years, years2: cmp ? years2 : null, countries, world: s.countries.length ? { total: worldTotal, list: worldList } : null,
      intl: Math.round(total * (s.countries.length ? 0.46 : 0.22)),
      inst: scale(Array.from({ length: 12 }, (_, i) => t("ex.inst", { x: L(i) }))),
      sources: scale(Array.from({ length: 10 }, (_, i) => t("ex.journal", { x: i + 1 }))),
      fields: scale(["Materials Science","Engineering","Energy","Chemistry","Physics and Astronomy","Medicine","Environmental Science","Computer Science"]),
      oa: [["closed", .41],["gold", .19],["hybrid", .14],["green", .12],["bronze", .11],["diamond", .03]].map(([k, w]) => [k, Math.round(total * w)]),
      works: Array.from({ length: 200 }, (_, i) => ({ title: t("ex.title", { n: i + 1 }), year: s.y1 + Math.floor(rnd() * (s.y2 - s.y1 + 1)),
        cites: Math.round(9000 / Math.pow(i + 1, 0.78)), doi: null, authors: [t("ex.author", { x: "A" }), t("ex.author", { x: "B" })], more: Math.floor(rnd() * 8),
        source: t("ex.journal1"), isOa: rnd() > .5, bases: null })),
      docs: Array.from({ length: 200 }, (_, i) => {
        const g = i % 4, pickN = (n, f) => Array.from({ length: n }, () => f()).filter((v, j, a) => a.indexOf(v) === j);
        return { year: s.y1 + Math.floor(rnd() * (s.y2 - s.y1 + 1)),
          kw: pickN(4, () => t("ex.kw", { x: L(g * 6 + Math.floor(rnd() * (rnd() < .8 ? 6 : 24)) % 24) })),
          countries: pickN(3, () => cw[Math.floor(Math.pow(rnd(), 2) * cw.length)][0]),
          authors: pickN(4, () => t("ex.author", { x: L(g * 5 + Math.floor(rnd() * 5)) })),
          inst: pickN(2, () => t("ex.inst", { x: L(g * 3 + Math.floor(rnd() * 3)) })) };
      }) },
    pat: { source: "demo", total: pYears.reduce((a, d) => a + d[1], 0) }
  };
}

/* ======================================================================
   IMPORT AND MERGE (WoS, Scopus, Publish or Perish)
   ====================================================================== */
function loadScript(src) {
  return new Promise((ok, ko) => { const el = document.createElement("script"); el.src = src; el.onload = ok; el.onerror = () => ko(new Error("Script: " + src)); document.head.appendChild(el); });
}
function parseDelimited(text, delim) {
  const rows = [], n = text.length, D = delim.charCodeAt(0), quotes = delim !== "\t";
  let row = [], i = 0;
  while (i < n) {
    let field;
    if (quotes && text.charCodeAt(i) === 34) {
      const parts = []; let j = i + 1;
      for (;;) {
        const k = text.indexOf('"', j);
        if (k === -1) { parts.push(text.slice(j)); i = n; break; }
        if (text.charCodeAt(k + 1) === 34) { parts.push(text.slice(j, k + 1)); j = k + 2; continue; }
        parts.push(text.slice(j, k)); i = k + 1; break;
      }
      let k = i; while (k < n) { const c = text.charCodeAt(k); if (c === D || c === 10 || c === 13) break; k++; }
      field = parts.join("") + text.slice(i, k); i = k;
    } else {
      let k = i; while (k < n) { const c = text.charCodeAt(k); if (c === D || c === 10 || c === 13) break; k++; }
      field = text.slice(i, k); i = k;
    }
    row.push(field);
    if (i >= n) break;
    const c = text.charCodeAt(i);
    if (c === D) { i++; if (i === n) row.push(""); continue; }
    if (c === 13) i++;
    if (text.charCodeAt(i) === 10) i++;
    rows.push(row); row = [];
  }
  if (row.length) rows.push(row);
  return rows;
}
function parseTagged(text) {
  const recs = []; let cur = null, tag = null;
  for (const raw of text.split(/\r?\n/)) {
    if (/^ER\s*$/.test(raw)) { if (cur) recs.push(cur); cur = null; tag = null; continue; }
    if (/^(FN|VR|EF)(\s|$)/.test(raw)) continue;
    const m = raw.match(/^([A-Z][A-Z0-9])\s(.*)$/);
    if (m) { tag = m[1]; cur = cur || {}; cur[tag] = cur[tag] ? cur[tag] + "\n" + m[2] : m[2]; }
    else if (/^\s{2,}\S/.test(raw) && cur && tag) cur[tag] += "\n" + raw.trim();
  }
  return recs.map(r => {
    const o = {};
    for (const [k, v] of Object.entries(r)) o[k.toLowerCase()] = ["AU", "AF", "C1", "C3"].includes(k) ? v.split("\n").join("; ") : v.split("\n").join(" ");
    return o;
  });
}
function rowsToObjects(rows) {
  const head = (rows[0] || []).map(h => h.replace(/^﻿/, "").trim().toLowerCase());
  return rows.slice(1).filter(r => r.some(x => String(x).trim())).map(r => { const o = {}; head.forEach((h, i) => { if (h) o[h] = r[i] ?? ""; }); return o; });
}
async function readFile(file) {
  if (/\.xlsx?$/i.test(file.name)) {
    if (!window.XLSX) await loadScript("https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js");
    const wb = XLSX.read(await file.arrayBuffer(), { type: "array" });
    const json = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: "" });
    return { recs: json.map(o => { const n = {}; for (const [k, v] of Object.entries(o)) n[k.trim().toLowerCase()] = v; return n; }), tagged: false };
  }
  const buf = new Uint8Array(await file.arrayBuffer());
  const enc = buf[0] === 0xFF && buf[1] === 0xFE ? "utf-16le" : buf[0] === 0xFE && buf[1] === 0xFF ? "utf-16be" : "utf-8";
  const text = new TextDecoder(enc).decode(buf).replace(/^﻿/, "");
  if (/^(FN |PT )/.test(text) && !/^PT\t/.test(text)) return { recs: parseTagged(text), tagged: true };
  const first = text.split(/\r?\n/, 1)[0];
  const cnt = d => first.split(d).length - 1;
  const delim = [["\t", cnt("\t")], [",", cnt(",")], [";", cnt(";")]].sort((a, b) => b[1] - a[1])[0][0];
  return { recs: rowsToObjects(parseDelimited(text, delim)), tagged: false };
}
const COLS = {
  title: ["title", "ti", "article title", "document title"],
  year: ["year", "py", "publication year"],
  cites: ["cites", "cited by", "tc", "times cited, all databases", "times cited, wos core", "z9", "citations", "citation count"],
  source: ["source title", "so", "journal", "publication name", "source"],
  doi: ["doi", "di"],
  authors: ["authors", "au", "author full names", "af", "author names"],
  affil: ["affiliations", "c1", "addresses", "authors with affiliations"],
  oa: ["open access", "oa", "open access designations"],
  type: ["document type", "dt", "type"],
  kw: ["author keywords", "de", "keywords", "author keywords (de)"],
  kwi: ["index keywords", "id", "keywords plus", "keywords plus®"],
  prov: ["provenance"]
};
const pick = (o, keys) => { for (const k of keys) if (k in o && String(o[k]).trim() !== "") return String(o[k]).trim(); return ""; };
const hasCol = (o, keys) => keys.some(k => k in o);
function undouble(v) {
  const parts = String(v || "").trim().split("; "), n = parts.length;
  if (n % 2 === 0 && n > 0 && parts.slice(0, n / 2).join("; ").toLowerCase() === parts.slice(n / 2).join("; ").toLowerCase()) return parts.slice(0, n / 2).join("; ");
  return String(v || "").trim();
}
const stripTags = s => String(s || "").replace(/<\/?(sub|sup|i|b|em|strong|scp|inf)>/gi, "").replace(/\s+/g, " ").trim();
const ntitle = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
const ndoi = d => String(d || "").trim().toLowerCase().replace(/^(https?:\/\/)?(dx\.)?doi\.org\//, "").replace(/\.$/, "");
function firstAuthor(au) {
  const a = String(au || "").split(";")[0].trim();
  if (!a) return "";
  if (a.includes(",")) return ntitle(a.split(",")[0]);
  const keep = a.split(/\s+/).filter(x => !/^([A-Z]\.?-?){1,3}\.?$/.test(x));
  return ntitle(keep.length ? keep.join(" ") : a);
}
function countriesFrom(affil) {
  if (!affil) return [];
  const out = new Set();
  for (const p of String(affil).replace(/\[[^\]]*\]/g, " ").split(/;|\n/)) {
    const seg = p.split(",").map(x => x.trim()).filter(Boolean);
    if (!seg.length) continue;
    const c = matchCountry(seg[seg.length - 1]);
    if (c) out.add(unify(c));
  }
  return [...out];
}
function oaClass(v) {
  const s = norm(v); if (!s) return "closed";
  if (/gold/.test(s)) return "gold"; if (/hybrid/.test(s)) return "hybrid"; if (/bronze/.test(s)) return "bronze"; if (/green/.test(s)) return "green";
  return /open/.test(s) ? "green" : "closed";
}
function detectBase(s0, tagged) {
  if ("gsrank" in s0 || "citesperyear" in s0 || "ecc" in s0) return "PoP";
  if ("eid" in s0 || "source title" in s0 || "link" in s0 && "cited by" in s0) return "Scopus";
  if (tagged || "ut" in s0 || "ut (unique wos id)" in s0 || "tc" in s0 || "times cited, all databases" in s0) return "WoS";
  return "Autre";
}
/* One normalized record */
function normalize(r, base) {
  const title = stripTags(undouble(pick(r, COLS.title)));
  const year = parseInt(pick(r, COLS.year), 10);
  const cites = parseInt(String(pick(r, COLS.cites)).replace(/\s/g, ""), 10);
  const au = pick(r, COLS.authors);
  const auList = au ? au.split(au.includes(";") ? ";" : ",").map(x => x.trim()).filter(Boolean) : [];
  const affil = pick(r, COLS.affil);
  const oaRaw = hasCol(r, COLS.oa) ? pick(r, COLS.oa) : null;
  let doi = pick(r, COLS.doi);
  const kwRaw = pick(r, COLS.kw) || pick(r, COLS.kwi);
  const kw = kwRaw ? [...new Set(kwRaw.split(";").map(x => x.trim().toLowerCase()).filter(x => x && x.length < 80))] : [];
  return {
    kw,
    title, nt: ntitle(title), year: year > 1000 ? year : null, doi: ndoi(doi), source: /^(scopus|web of science|wos)$/i.test(pick(r, COLS.source)) ? "" : undouble(pick(r, COLS.source)),
    authors: auList, fa: firstAuthor(au), affil, countries: countriesFrom(affil), oaRaw, type: undouble(pick(r, COLS.type)),
    bases: [base], citesBy: { [base]: isNaN(cites) ? null : cites }, cites: isNaN(cites) ? 0 : cites
  };
}
let FILES = [];   // { name, base, recs (normalized), raw: records read, internal: internal duplicates }
let MERGE = null; // merge result
function dedupeWithin(recs) {
  const seen = new Set(), out = []; let dropped = 0;
  for (const r of recs) {
    const k = r.doi ? "d:" + r.doi : "t:" + r.nt + "|" + r.year;
    if (seen.has(k)) { dropped++; continue; }
    seen.add(k); out.push(r);
  }
  return { out, dropped };
}
function mergeInto(m, r, rule) {
  for (const b of r.bases) if (!m.bases.includes(b)) m.bases.push(b);
  for (const [b, v] of Object.entries(r.citesBy)) if (v != null) m.citesBy[b] = Math.max(m.citesBy[b] ?? 0, v);
  m.cites = Math.max(m.cites, r.cites);
  for (const k of ["doi", "source", "affil", "type"]) if (!m[k] && r[k]) m[k] = r[k];
  if (!m.year && r.year) m.year = r.year;
  if (!m.authors.length && r.authors.length) m.authors = r.authors;
  if (m.oaRaw == null && r.oaRaw != null) m.oaRaw = r.oaRaw;
  m.countries = [...new Set([...m.countries, ...r.countries])];
  m.kw = [...new Set([...(m.kw || []), ...(r.kw || [])])];
  if (r.authors.length > m.authors.length) m.authors = r.authors;
  m.rules = [...(m.rules || []), rule];
}
const wordSet = s => new Set(s.split(" ").filter(w => w.length > 2));
function jaccard(a, b) { let i = 0; for (const x of a) if (b.has(x)) i++; return i / (a.size + b.size - i || 1); }
function runMerge() {
  const master = [], byDoi = new Map(), byKey = new Map(), byTY = new Map();
  let nDoi = 0, nTitle = 0, review = [];
  const index = (m, i) => {
    if (m.doi) byDoi.set(m.doi, i);
    byKey.set(m.nt + "|" + m.year + "|" + m.fa, i);
    const k = m.nt + "|" + m.year; if (!byTY.has(k)) byTY.set(k, []); byTY.get(k).push(i);
  };
  FILES.forEach((f, fi) => {
    const addedHere = [];
    for (const r0 of f.recs) {
      const r = { ...r0, bases: [...r0.bases], citesBy: { ...r0.citesBy }, countries: [...r0.countries], fileIdx: fi };
      let i = null, rule = null;
      if (r.doi && byDoi.has(r.doi) && master[byDoi.get(r.doi)].fileIdx !== fi) { i = byDoi.get(r.doi); rule = "doi"; }
      if (i == null && r.nt) {
        const k = r.nt + "|" + r.year + "|" + r.fa;
        if (byKey.has(k) && master[byKey.get(k)].fileIdx !== fi) { i = byKey.get(k); rule = "title"; }
      }
      if (i == null && r.nt) {
        const c = (byTY.get(r.nt + "|" + r.year) || []).filter(j => master[j].fileIdx !== fi);
        if (c.length === 1 && (!r.doi || !master[c[0]].doi)) { i = c[0]; rule = "title"; }
      }
      if (i != null) { mergeInto(master[i], r, rule); rule === "doi" ? nDoi++ : nTitle++; }
      else { const idx = master.push(r) - 1; index(r, idx); addedHere.push(idx); }
    }
    /* near-duplicates: new records of this file vs unmatched records of previous files */
    if (fi > 0) {
      const earlier = master.filter(m => m.fileIdx < fi && m.bases.length === 1).map(m => ({ m, ws: wordSet(m.nt) }));
      for (const idx of addedHere) {
        const r = master[idx]; if (!r.nt) continue;
        const ws = wordSet(r.nt); if (ws.size < 3) continue;
        let best = null;
        for (const e of earlier) {
          if (r.year && e.m.year && Math.abs(r.year - e.m.year) > 1) continue;
          if (Math.abs(e.ws.size - ws.size) > Math.max(3, ws.size * 0.3)) continue;
          const j = jaccard(ws, e.ws);
          if (j >= 0.85 && (!best || j > best.j)) best = { j, a: e.m, b: r };
        }
        if (best) review.push(best);
      }
    }
  });
  MERGE = { records: master, nDoi, nTitle, review, raw: FILES.reduce((a, f) => a + f.raw, 0) };
  return MERGE;
}
function dataFromMerge(mg) {
  const recs = mg.records;
  const yearMap = new Map(), cMap = new Map(), sMap = new Map(), oaMap = new Map();
  let withCountry = 0, intl = 0, authorsSum = 0, hasOA = false, hasAffil = false;
  for (const r of recs) {
    if (r.year) yearMap.set(r.year, (yearMap.get(r.year) || 0) + 1);
    if (r.source) sMap.set(r.source, (sMap.get(r.source) || 0) + 1);
    if (r.affil) hasAffil = true;
    if (r.countries.length) { withCountry++; r.countries.forEach(c => cMap.set(c, (cMap.get(c) || 0) + 1)); if (r.countries.length > 1) intl++; }
    if (r.oaRaw != null) { hasOA = true; const k = oaClass(r.oaRaw); oaMap.set(k, (oaMap.get(k) || 0) + 1); }
    authorsSum += r.authors.length;
  }
  const ys = [...yearMap.keys()];
  const works = recs.map(r => ({ title: r.title, year: r.year, cites: r.cites, doi: r.doi ? "https://doi.org/" + r.doi : null,
    authors: r.authors.slice(0, 3), more: Math.max(0, r.authors.length - 3), source: r.source, isOa: r.oaRaw != null && oaClass(r.oaRaw) !== "closed", bases: r.bases }))
    .sort((a, b) => b.cites - a.cites);
  return {
    mode: "file", range: ys.length ? [Math.min(...ys), Math.max(...ys)] : [CUR_YEAR, CUR_YEAR], selected: [],
    total: recs.length, years: [...yearMap.entries()].sort((a, b) => a[0] - b[0]), years2: null,
    countries: cMap.size ? [...cMap.entries()].sort((a, b) => b[1] - a[1]) : null, countryCoverage: recs.length ? withCountry / recs.length : 0,
    hasAffil, world: null, intl: hasAffil ? intl : null, inst: null, fields: null,
    sources: [...sMap.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15), oa: hasOA ? [...oaMap.entries()] : null,
    works, authorsAvg: recs.length ? authorsSum / recs.length : null,
    docs: recs.map(r => ({ year: r.year, kw: r.kw || [], countries: r.countries, authors: r.authors, inst: [] }))
  };
}
function mergedCSV() {
  const rows = [["Title", "Year", "Source title", "Cited by", "DOI", "Authors", "Affiliations", "Countries", "Open Access", "Document Type", "Provenance",
    ...[...new Set(FILES.map(f => f.base))].map(b => "Cited by (" + b + ")")]];
  const bases = [...new Set(FILES.map(f => f.base))];
  for (const r of MERGE.records) rows.push([r.title, r.year || "", r.source, r.cites, r.doi, r.authors.join("; "), r.affil, r.countries.join("; "),
    r.oaRaw ?? "", r.type, r.bases.join(" + "), ...bases.map(b => r.citesBy[b] ?? "")]);
  return csv(rows);
}
async function addFiles(list) {
  for (const file of list) {
    setStatus("", t("st.reading", { name: file.name }));
    try {
      const { recs, tagged } = await readFile(file);
      if (!recs.length) throw new Error(t("file.errEmpty", { name: file.name }));
      if (!hasCol(recs[0], COLS.title)) throw new Error(t("file.errTitle", { name: file.name }));
      let base = detectBase(recs[0], tagged);
      if (hasCol(recs[0], COLS.prov) && "cited by" in recs[0] && !("eid" in recs[0])) base = "Intelligentrix";
      const normed = recs.map(r => normalize(r, base));
      const { out, dropped } = dedupeWithin(normed);
      FILES.push({ name: file.name, base, recs: out, raw: recs.length, internal: dropped });
    } catch (e) { setStatus("err", e.message); return; }
  }
  refreshFiles();
}
function refreshFiles() {
  const box = $("fileList");
  box.hidden = !FILES.length;
  box.innerHTML = FILES.length ? `<span class="flabel">${esc(t("imp.loaded"))}</span>` + FILES.map((f, i) =>
    `<span class="fchip"><b>${esc(f.base === "Autre" ? t("file.generic") : f.base)}</b> ${esc(f.name)} · ${fmt(f.raw)}<button type="button" data-rm="${i}" aria-label="${esc(t("imp.remove"))} ${esc(f.name)}">×</button></span>`).join("") +
    `<button type="button" class="ghost" id="clearFiles">${esc(t("imp.clear"))}</button>` : "";
  box.querySelectorAll("[data-rm]").forEach(b => b.addEventListener("click", () => { FILES.splice(Number(b.dataset.rm), 1); refreshFiles(); }));
  const cl = $("clearFiles"); if (cl) cl.addEventListener("click", () => { FILES = []; refreshFiles(); });
  if (!FILES.length) { MERGE = null; if (DATA && DATA.mode === "file") { DATA = null; } $("mergePanel").hidden = true; $("fileBanner").hidden = true; setStatus("", t("st.chooseFile")); return; }
  runMerge();
  DATA = dataFromMerge(MERGE); PAT = null;
  $("demoBanner").hidden = true;
  renderFileBanner(); renderAll();
  $("updated").textContent = now();
  setStatus("live", t("st.fileDone"));
}
function renderFileBanner() {
  if (!DATA || DATA.mode !== "file") return;
  const formats = [...new Set(FILES.map(f => f.base === "Autre" ? t("file.generic") : f.base))].join(" + ");
  $("fileBanner").innerHTML = t("file.banner", { n: FILES.length, formats: esc(formats), total: fmt(DATA.total) }) +
    (DATA.countries ? t("file.countries", { p: pct(DATA.countryCoverage) }) : t("file.noAffil")) + t("file.private");
  $("fileBanner").hidden = false;
}
function renderMerge() {
  const p = $("mergePanel");
  if (!DATA || DATA.mode !== "file" || !MERGE) { p.hidden = true; return; }
  p.hidden = false;
  const mg = MERGE, dups = mg.nDoi + mg.nTitle;
  $("mergeSrc").textContent = [...new Set(FILES.map(f => f.base))].join(" + ");
  const items = [
    [t("m.s.read"), fmt(mg.raw), t("m.s.inFiles", { n: FILES.length })],
    [t("m.s.dups"), fmt(dups), `${t("m.s.byDoi", { n: fmt(mg.nDoi) })} · ${t("m.s.byTitle", { n: fmt(mg.nTitle) })}`],
    [t("m.s.unique"), fmt(mg.records.length), ""],
    [t("m.s.review"), fmt(mg.review.length), t("m.s.reviewS")]
  ];
  $("mergeStats").innerHTML = items.map(([k, v, s]) => `<div><span class="k">${esc(k)}</span><span class="v">${esc(v)}</span><span class="s">${esc(s)}</span></div>`).join("");
  $("tFiles").tBodies[0].innerHTML = FILES.map(f => `<tr><td>${esc(f.name)}</td><td>${esc(f.base === "Autre" ? t("file.generic") : f.base)}</td><td class="n">${fmt(f.raw)}</td><td class="n">${fmt(f.internal)}</td><td class="n">${fmt(f.recs.length)}</td></tr>`).join("");
  const prov = new Map(); mg.records.forEach(r => { const k = r.bases.join(" + "); prov.set(k, (prov.get(k) || 0) + 1); });
  const rows = [...prov.entries()].sort((a, b) => b[0].split(" + ").length - a[0].split(" + ").length || b[1] - a[1]);
  $("tProv").tBodies[0].innerHTML = rows.map(([k, n]) => `<tr><td>${esc(k)}</td><td class="n">${fmt(n)}</td><td class="n">${pct(n / mg.records.length)}</td></tr>`).join("");
  /* coverage over the common years, for two databases */
  let cov = "";
  const bases = [...new Set(FILES.map(f => f.base))];
  if (bases.length === 2) {
    const yrs = b => new Set(mg.records.filter(r => r.bases.includes(b) && r.year).map(r => r.year));
    const ya = yrs(bases[0]), yb = yrs(bases[1]); const common = [...ya].filter(y => yb.has(y)).sort();
    if (common.length) {
      const inYears = r => common.includes(r.year);
      const a = mg.records.filter(r => inYears(r) && r.bases.includes(bases[0]));
      const both = a.filter(r => r.bases.includes(bases[1])).length;
      const b = mg.records.filter(r => inYears(r) && r.bases.includes(bases[1]));
      const span = common.length > 1 ? `${common[0]}–${common[common.length - 1]}` : String(common[0]);
      cov = " " + t("m.coverage", { y: span, a: pct(a.length ? both / a.length : 0), b1: bases[0], b2: bases[1] }) + " " +
        t("m.coverage", { y: span, a: pct(b.length ? both / b.length : 0), b1: bases[1], b2: bases[0] });
    }
  }
  $("mergeNote").textContent = t("m.note") + cov;
  $("reviewBox").hidden = !mg.review.length;
  $("tReview").tBodies[0].innerHTML = mg.review.slice(0, 100).map(x => `<tr><td class="n">${pct(x.j)}</td><td>${esc(x.a.title)}<div class="w-meta">${esc(x.a.bases.join(" + "))}</div></td><td>${esc(x.b.title)}<div class="w-meta">${esc(x.b.bases.join(" + "))}</div></td><td class="n">${x.a.year ?? "—"} / ${x.b.year ?? "—"}</td></tr>`).join("");
}
/* ======================================================================
   SCOPUS AND WEB OF SCIENCE BY API (the visitor's own keys, kept in this browser)
   Scopus: called directly from the browser (Elsevier allows it; access may depend on the institution's network).
     With a subscription: cursor pagination, 200 records per page. Without (or off campus): 25 per page, 5,000 at most.
   Web of Science Starter: Clarivate blocks browser calls, so the call goes through the Worker (/wos/documents).
   Results are converted into rows with the same column names as the exports, then merged like imported files.
   ====================================================================== */
let aqCtl = null;
/* a pause that ends at once when the visitor clicks "Stop" */
const aqSleep = (ms, signal) => new Promise((res, rej) => {
  if (signal && signal.aborted) return rej(new DOMException("Aborted", "AbortError"));
  const id = setTimeout(res, ms);
  if (signal) signal.addEventListener("abort", () => { clearTimeout(id); rej(new DOMException("Aborted", "AbortError")); }, { once: true });
});
const aqName = b => ({ wos: "Web of Science", openalex: "OpenAlex", crossref: "Crossref" })[b] || "Scopus";
let AQC = [];   // countries chosen for API queries (ISO codes)
const aqChips = makeChips("aqchips", "aqcInput", () => AQC, v => { AQC = v; });
const aqLine = (cls, text) => `<div class="${cls || ""}">${esc(text)}</div>`;
function aqUi() {
  $("aqCompleteBox").hidden = !$("aqUseScopus").checked;
}
["aqUseScopus", "aqUseWos"].forEach(id => $(id).addEventListener("change", aqUi));
function openSettings() { const el = $("settings"); el.hidden = false; $("btnSettings").setAttribute("aria-expanded", "true"); el.scrollIntoView({ behavior: "smooth", block: "start" }); }
/* Error text sent back by the API (Scopus: service-error.status.statusText; WoS: message / error). */
async function apiErrText(r) {
  try {
    const j = await r.json(), se = j["service-error"] && j["service-error"].status;
    return (se && (se.statusText || se.statusCode)) || j.message || j.error || (j.error_response && j.error_response.message) || "";
  } catch { return ""; }
}
function aqErr(b, status, detail) {
  const key = status === 400 ? "aq.err400" : status === 403 ? "aq.err403" : status === 401 ? "aq.err401" : "aq.err";
  return Object.assign(new Error(t(key, { b: aqName(b), s: status, msg: "HTTP " + status }) + (detail ? " (" + detail + ")" : "")), { shown: true, status });
}
async function aqFetch(b, url, opts, onWait) {
  for (let attempt = 0; ; attempt++) {
    let r;
    try { r = await fetch(url, opts); }
    catch (e) {
      if (e.name === "AbortError") throw e;
      // a connection cut by the server (often Crossref when busy): retry twice, a little later
      if (attempt < 2) { onWait(3 * (attempt + 1)); await aqSleep(3000 * (attempt + 1), opts && opts.signal); continue; }
      throw Object.assign(new Error(t("aq.errNet", { b: aqName(b), msg: e.message })), { shown: true, net: true });
    }
    if (r.status === 429 && attempt < 6) {
      const s = Math.min(60, Math.max(2, parseInt(r.headers.get("Retry-After"), 10) || 2 * (attempt + 1)));
      onWait(s); await aqSleep(s * 1000, opts && opts.signal); continue;
    }
    if (!r.ok) throw aqErr(b, r.status, await apiErrText(r));
    return r.json();
  }
}
/* Scopus Search. Tries the subscriber mode first, then falls back to the limited mode if Elsevier refuses it (400). */
async function fetchScopus(q, max, complete, key, signal, progress, out) {
  const modes = [{ cursor: true, per: complete ? 25 : 200 }, { cursor: true, per: 25 }, { cursor: false, per: 25 }];
  let mi = complete ? 1 : 0;
  let cursor = "*", start = 0, total = 0;
  while (out.length < max) {
    const m = modes[mi];
    const u = new URL("https://api.elsevier.com/content/search/scopus");
    u.searchParams.set("query", q); u.searchParams.set("count", String(Math.min(m.per, max - out.length)));
    if (complete) u.searchParams.set("view", "COMPLETE");
    u.searchParams.set("apiKey", key);
    if (m.cursor) u.searchParams.set("cursor", cursor); else u.searchParams.set("start", String(start));
    let j;
    try { j = await aqFetch("scopus", u.toString(), { headers: { Accept: "application/json" }, signal }, s => progress(out.length, Math.min(total || max, max), s)); }
    // 400 or 403 on the first page (e.g. "Use of the cursor parameter is restricted"): try the next, more limited mode.
    catch (e) { if ((e.status === 400 || e.status === 403) && !out.length && mi < modes.length - 1) { mi++; continue; } throw e; }
    const sr = j["search-results"] || {};
    total = parseInt(sr["opensearch:totalResults"], 10) || 0;
    const entries = (sr.entry || []).filter(e => !e.error);
    if (!entries.length) break;
    out.push(...entries); start += entries.length;
    const cap = m.cursor ? total : Math.min(total, 5000);
    progress(out.length, Math.min(cap, max));
    if (out.length >= cap) break;
    if (m.cursor) { const nx = sr.cursor && sr.cursor["@next"]; if (!nx || nx === cursor) break; cursor = nx; }
    await sleep(150);
  }
  return { total, limited: mi === 2 };
}
function scopusRow(e) {
  const arr = x => x == null ? [] : Array.isArray(x) ? x : [x];
  const authors = arr(e.author).map(a => a.authname || [a.surname, a["given-name"]].filter(Boolean).join(", ")).filter(Boolean);
  const affil = arr(e.affiliation).map(a => [a.affilname, a["affiliation-city"], a["affiliation-country"]].filter(Boolean).join(", ")).filter(Boolean);
  const oaLabels = e.freetoreadLabel && arr(e.freetoreadLabel.value).map(v => v.$ || v).filter(Boolean);
  const isOa = e.openaccessFlag === true || e.openaccessFlag === "true" || e.openaccess === "1" || e.openaccess === 1;
  return {
    "title": e["dc:title"] || "", "year": String(e["prism:coverDate"] || "").slice(0, 4), "cited by": e["citedby-count"] ?? "",
    "source title": e["prism:publicationName"] || "", "doi": e["prism:doi"] || "",
    "authors": (authors.length ? authors : arr(e["dc:creator"])).join("; "), "affiliations": affil.join("; "),
    "open access": oaLabels && oaLabels.length ? oaLabels.join("; ") : isOa ? "Open Access" : "",
    "document type": e.subtypeDescription || "", "author keywords": String(e.authkeywords || "").split("|").map(x => x.trim()).filter(Boolean).join("; "),
    "eid": e.eid || ""
  };
}
/* Web of Science Starter: 50 records per page, through the Worker. */
async function fetchWos(q, max, key, signal, progress, out) {
  if (store.get("wosKind", "starter") === "expanded") return fetchWosExpanded(q, max, key, signal, progress, out);
  let page = 1, total = 0;
  while (out.length < max) {
    const u = new URL(cfg.worker + "/wos/documents");
    u.searchParams.set("db", "WOS"); u.searchParams.set("q", q); u.searchParams.set("limit", "50"); u.searchParams.set("page", String(page));
    const j = await aqFetch("wos", u.toString(), { headers: { "X-ApiKey": key }, signal }, s => progress(out.length, Math.min(total || max, max), s));
    total = (j.metadata && j.metadata.total) || 0;
    const hits = j.hits || [];
    if (!hits.length) break;
    out.push(...hits); progress(out.length, Math.min(total, max));
    if (out.length >= total) break;
    page++; await sleep(600);
  }
  return { total };
}
/* Web of Science API Expanded: 100 full records per request (with author addresses), through the Worker. */
async function fetchWosExpanded(q, max, key, signal, progress, out) {
  let first = 1, total = 0;
  while (out.length < max) {
    const u = new URL(cfg.worker + "/wos/expanded");
    u.searchParams.set("databaseId", "WOS"); u.searchParams.set("usrQuery", q);
    u.searchParams.set("count", String(Math.min(100, max - out.length))); u.searchParams.set("firstRecord", String(first));
    const j = await aqFetch("wos", u.toString(), { headers: { "X-ApiKey": key }, signal }, s => progress(out.length, Math.min(total || max, max), s));
    total = (j.QueryResult && j.QueryResult.RecordsFound) || 0;
    const recs = j.Data && j.Data.Records && j.Data.Records.records && j.Data.Records.records.REC;
    const list = recs == null ? [] : Array.isArray(recs) ? recs : [recs];
    if (!list.length) break;
    list.forEach(r => out.push({ __x: true, r }));
    first += list.length; progress(out.length, Math.min(total, max));
    if (out.length >= total || first > 100000) break;
    await aqSleep(400, signal);
  }
  return { total };
}
function wosxRow(rec) {
  const arr = x => x == null || x === "" ? [] : Array.isArray(x) ? x : [x];
  const txt = x => x == null ? "" : typeof x === "object" ? String(x.content ?? "") : String(x);
  const sd = rec.static_data || {}, sm = sd.summary || {}, fm = sd.fullrecord_metadata || {}, dd = rec.dynamic_data || {};
  const titles = arr(sm.titles && sm.titles.title);
  const title = txt(titles.find(x => x.type === "item")), source = txt(titles.find(x => x.type === "source"));
  const pi = sm.pub_info || {};
  const names = arr(sm.names && sm.names.name).filter(n => !n.role || n.role === "author").sort((a, b) => (a.seq_no || 0) - (b.seq_no || 0));
  const addr = arr(fm.addresses && fm.addresses.address_name).map(a => {
    const sp = a.address_spec || {}, orgs = arr(sp.organizations && sp.organizations.organization);
    const org = txt(orgs.find(o => o && o.pref === "Y") || orgs[0]) || (sp.full_address || "").split(",")[0];
    return [org, sp.country].filter(Boolean).join(", ");
  }).filter(Boolean);
  const tc = arr(dd.citation_related && dd.citation_related.tc_list && dd.citation_related.tc_list.silo_tc);
  const cites = (tc.find(x => x.coll_id === "WOS") || tc[0] || {}).local_count;
  const ids = arr(dd.cluster_related && dd.cluster_related.identifiers && dd.cluster_related.identifiers.identifier);
  const doi = (ids.find(x => x.type === "doi") || ids.find(x => x.type === "xref_doi") || {}).value || "";
  const kw = arr(fm.keywords && fm.keywords.keyword).map(txt).filter(Boolean);
  return {
    "title": title, "year": String(pi.pubyear || ""), "times cited, wos core": cites ?? "", "source title": source, "doi": doi,
    "authors": names.map(n => n.wos_standard || n.display_name || n.full_name).filter(Boolean).join("; "),
    "affiliations": [...new Set(addr)].join("; "), "document type": arr(sm.doctypes && sm.doctypes.doctype).map(txt).join("; "),
    "author keywords": kw.join("; "), "ut": rec.UID || ""
  };
}
function wosRow(h) {
  if (h && h.__x) return wosxRow(h.r);
  const arr = x => x == null ? [] : Array.isArray(x) ? x : [x];
  const src = h.source || {}, ids = h.identifiers || {};
  const cites = arr(h.citations).find(c => /wos/i.test(c.db || "")) || arr(h.citations)[0] || {};
  return {
    "title": h.title || "", "year": String(src.publishYear || ""), "times cited, wos core": cites.count ?? "",
    "source title": src.sourceTitle || "", "doi": ids.doi || "",
    "authors": arr(h.names && h.names.authors).map(a => a.wosStandard || a.displayName).filter(Boolean).join("; "),
    "document type": arr(h.types).join("; "), "author keywords": arr(h.keywords && h.keywords.authorKeywords).join("; "), "ut": h.uid || ""
  };
}
$("aqform").addEventListener("submit", async e => {
  e.preventDefault();
  if (aqCtl) return;
  const topic = $("aqTopic").value.trim();
  const jobs = [];
  if ($("aqUseScopus").checked) jobs.push({ b: "scopus", q: $("aqQScopus").value.trim() || (topic ? `TITLE-ABS-KEY(${topic})` : "") });
  if ($("aqUseWos").checked) jobs.push({ b: "wos", q: $("aqQWos").value.trim() || (topic ? `TS=(${topic})` : "") });
  if ($("aqUseOa").checked) jobs.push({ b: "openalex", q: topic });
  if ($("aqUseCr").checked) jobs.push({ b: "crossref", q: topic });
  if ($("aqcInput").value.trim()) aqChips.add();
  const ctry = AQC.slice(), ctryEn = ctry.map(c => enName(c));
  if (!jobs.length) { $("aqMsg").innerHTML = aqLine("err", t("aq.needSource")); return; }
  if (!jobs.some(j => j.q)) { $("aqMsg").innerHTML = aqLine("err", t("aq.needTopic")); $("aqTopic").focus(); return; }
  for (const j of jobs) {
    if (!j.q || j.b === "openalex" || j.b === "crossref") continue;
    if (!(store.get(j.b === "wos" ? "wosKey" : "scopusKey", "") || "").trim()) {
      $("aqMsg").innerHTML = `<div class="err">${esc(t("aq.needKey", { b: aqName(j.b) }))}<button type="button" class="ghost" id="aqOpenSet">${esc(t("aq.openSettings"))}</button></div>`;
      $("aqOpenSet").addEventListener("click", openSettings); return;
    }
    if (j.b === "wos" && !cfg.worker) { $("aqMsg").innerHTML = aqLine("err", t("aq.needWorker")); return; }
  }
  const y1 = parseInt($("aqY1").value, 10), y2 = parseInt($("aqY2").value, 10);
  const max = Number($("aqMax").value) || 1000, complete = $("aqComplete").checked;
  store.set("aqlast", JSON.stringify({ topic, qs: $("aqQScopus").value, qw: $("aqQWos").value, us: $("aqUseScopus").checked, uw: $("aqUseWos").checked, uo: $("aqUseOa").checked, uc: $("aqUseCr").checked, ctry, y1: $("aqY1").value, y2: $("aqY2").value, max, complete }));
  aqCtl = new AbortController();
  $("aqGo").disabled = true; $("aqStop").hidden = false; setProgress(-1);
  const lines = [], show = cur => { $("aqMsg").innerHTML = lines.join("") + (cur || ""); };
  for (let k = 0; k < jobs.length; k++) {
    const { b } = jobs[k];
    let q = jobs[k].q;
    if (!q) { lines.push(aqLine("", t(b === "openalex" || b === "crossref" ? "aq.needTopicFor" : "aq.skip", { b: aqName(b) }))); show(); continue; }
    if (b === "crossref" && ctry.length) { lines.push(aqLine("", t("aq.ctryCr"))); show(); continue; }
    const a = y1 || (y2 ? 1900 : 0), z = y2 || (y1 ? CUR_YEAR : 0);
    let qNoCtry = null;
    if (b === "scopus" || b === "wos") {
      if (a) q = b === "wos" ? `(${q}) AND PY=(${a}-${z})` : `(${q}) AND PUBYEAR > ${a - 1} AND PUBYEAR < ${z + 1}`;
      if (ctry.length) {
        qNoCtry = q;
        q = b === "wos" ? `(${q}) AND CU=(${ctryEn.map(n => `"${n}"`).join(" OR ")})` : `(${q}) AND (${ctryEn.map(n => `AFFILCOUNTRY("${n}")`).join(" OR ")})`;
      }
    }
    const key = (store.get(b === "wos" ? "wosKey" : "scopusKey", "") || "").trim();
    const bmax = b === "wos" && store.get("wosKind", "starter") !== "expanded" ? Math.min(max, 5000) : max;
    let got = [], total = 0, limited = false, stopped = false;
    const acc = [], mapRow = ({ wos: wosRow, openalex: openAlexRow, crossref: crossrefRow })[b] || scopusRow;
    const progress = (n, m, wait) => { show(aqLine("", t("aq.progress", { b: aqName(b), n: fmt(n), m: fmt(m) }) + (wait ? t("aq.wait", { s: wait }) : ""))); setProgress(m ? (k + n / m) / jobs.length : -1); };
    progress(0, bmax);
    try {
      let res;
      if (b === "openalex") res = await fetchOpenAlex(q, ctry, a, z, bmax, aqCtl.signal, progress, acc);
      else if (b === "crossref") res = await fetchCrossref(q, a, z, bmax, aqCtl.signal, progress, acc);
      else if (b === "wos") {
        try { res = await fetchWos(q, bmax, key, aqCtl.signal, progress, acc); }
        catch (e) { if (e.status === 400 && qNoCtry && !acc.length) { lines.push(aqLine("", t("aq.ctryWos"))); res = await fetchWos(qNoCtry, bmax, key, aqCtl.signal, progress, acc); } else throw e; }
      } else res = await fetchScopus(q, bmax, complete, key, aqCtl.signal, progress, acc);
      got = acc.slice(0, bmax).map(mapRow); total = res.total; limited = !!res.limited;
      lines.push(got.length ? aqLine("ok", t("aq.done", { b: aqName(b), n: fmt(got.length), t: fmt(total) }) + (limited ? t("aq.ltd") : "")) : aqLine("", t("aq.empty", { b: aqName(b) })));
    } catch (err) {
      got = acc.slice(0, bmax).map(mapRow);   // records already retrieved are kept
      if (err.name === "AbortError") { stopped = true; lines.push(aqLine("", t("aq.stopped", { n: fmt(got.length) }))); }
      else lines.push(aqLine("err", (err.shown ? err.message : t("aq.err", { b: aqName(b), msg: err.message })) + (got.length ? t("aq.partial", { n: fmt(got.length) }) : "")));
    }
    show();
    if (got.length) {
      const base = ({ wos: "WoS", openalex: "OpenAlex", crossref: "Crossref" })[b] || "Scopus";
      const { out, dropped } = dedupeWithin(got.map(r => normalize(r, base)));
      FILES.push({ name: aqName(b) + " API · " + jobs[k].q.slice(0, 60) + (ctry.length ? " · " + ctry.join(", ") : ""), base, recs: out, raw: got.length, internal: dropped });
      refreshFiles();
    }
    if (stopped) break;
  }
  aqCtl = null; $("aqGo").disabled = false; $("aqStop").hidden = true; setProgress(null);
});
$("aqStop").addEventListener("click", () => { if (aqCtl) aqCtl.abort(); });
try {
  const al = JSON.parse(store.get("aqlast", "null"));
  if (al && typeof al === "object") {
    $("aqTopic").value = al.topic || ""; $("aqQScopus").value = al.qs || ""; $("aqQWos").value = al.qw || "";
    if (al.us != null) $("aqUseScopus").checked = !!al.us; if (al.uw != null) $("aqUseWos").checked = !!al.uw;
    $("aqUseOa").checked = !!al.uo; $("aqUseCr").checked = !!al.uc;
    if (Array.isArray(al.ctry)) AQC = al.ctry.filter(c => ISO.includes(c));
    $("aqY1").value = al.y1 || ""; $("aqY2").value = al.y2 || ""; $("aqComplete").checked = !!al.complete; if (al.max) $("aqMax").value = String(al.max);
    if (al.qs || al.qw) $("aqAdv").open = true;
  }
} catch {}
aqUi(); aqChips.draw();

/* OpenAlex: free, through the site's proxy (with its key) or directly; cursor pagination, 200 per page. */
async function fetchOpenAlex(topic, ctry, a, z, max, signal, progress, out) {
  let cursor = "*", total = 0;
  const filter = buildFilter({ q: topic, countries: ctry }, { y1: a || 1900, y2: z || CUR_YEAR, type: "", oa: false });
  while (out.length < max && cursor) {
    if (signal.aborted) throw new DOMException("Aborted", "AbortError");
    let j;
    try {
      j = await getJSON(oaURL("/works", { filter, per_page: Math.min(200, max - out.length), cursor,
        select: "id,doi,display_name,publication_year,cited_by_count,authorships,primary_location,open_access,keywords,type" }));
    } catch (e) { throw Object.assign(new Error(t("aq.err", { b: "OpenAlex", msg: e.message })), { shown: true }); }
    total = (j.meta && j.meta.count) || 0;
    const res = j.results || [];
    if (!res.length) break;
    out.push(...res); progress(out.length, Math.min(total, max));
    cursor = j.meta && j.meta.next_cursor;
    await sleep(100);
  }
  return { total };
}
function openAlexRow(w) {
  const au = w.authorships || [];
  const affil = au.flatMap(a => (a.institutions || []).length
    ? a.institutions.map(i => [i.display_name, i.country_code ? enName(String(i.country_code).toUpperCase()) : ""].filter(Boolean).join(", "))
    : (a.countries || []).map(c => enName(String(c).toUpperCase())));
  const src = w.primary_location && w.primary_location.source;
  const oa = w.open_access || {};
  return {
    "title": w.display_name || "", "year": String(w.publication_year || ""), "cited by": w.cited_by_count ?? "",
    "source title": (src && src.display_name) || "", "doi": w.doi || "",
    "authors": au.map(a => a.author && a.author.display_name).filter(Boolean).join("; "),
    "affiliations": [...new Set(affil)].join("; "),
    "open access": oa.is_oa ? (oa.oa_status === "diamond" ? "gold" : oa.oa_status || "open") : "", "document type": w.type || "",
    "author keywords": (w.keywords || []).map(k => k.display_name).filter(Boolean).join("; ")
  };
}
/* Crossref: free, called directly (or through the site's proxy if the direct call keeps failing); cursor pagination.
   It has no reliable affiliations, so no country filter. */
async function fetchCrossref(topic, a, z, max, signal, progress, out) {
  let cursor = "*", total = 0, viaProxy = false;
  while (out.length < max && cursor) {
    const u = new URL(viaProxy ? cfg.worker + "/crossref/works" : "https://api.crossref.org/works");
    u.searchParams.set("query.bibliographic", topic);
    const f = []; if (a) f.push("from-pub-date:" + a); if (z) f.push("until-pub-date:" + z);
    if (f.length) u.searchParams.set("filter", f.join(","));
    u.searchParams.set("rows", String(Math.min(200, max - out.length))); u.searchParams.set("cursor", cursor);
    u.searchParams.set("select", "DOI,title,issued,is-referenced-by-count,container-title,author,type,subject");
    let j;
    try { j = await aqFetch("crossref", u.toString(), { signal }, s => progress(out.length, Math.min(total || max, max), s)); }
    catch (e) { if (e.net && !viaProxy && cfg.worker) { viaProxy = true; continue; } throw e; }
    const m = j.message || {};
    total = m["total-results"] || 0;
    const items = m.items || [];
    if (!items.length) break;
    out.push(...items); progress(out.length, Math.min(total, max));
    cursor = m["next-cursor"]; await sleep(300);
  }
  return { total };
}
function crossrefRow(it) {
  const au = it.author || [];
  const dp = it.issued && it.issued["date-parts"] && it.issued["date-parts"][0];
  return {
    "title": (it.title || [])[0] || "", "year": dp && dp[0] ? String(dp[0]) : "", "cited by": it["is-referenced-by-count"] ?? "",
    "source title": (it["container-title"] || [])[0] || "", "doi": it.DOI || "",
    "authors": au.map(x => [x.family, x.given].filter(Boolean).join(", ") || x.name).filter(Boolean).join("; "),
    "affiliations": [...new Set(au.flatMap(x => (x.affiliation || []).map(y => y.name)).filter(Boolean))].join("; "),
    "document type": it.type || "", "author keywords": (it.subject || []).join("; ")
  };
}

$("btnDownload").addEventListener("click", async () => {
  if (!MERGE) return;
  const data = "\uFEFF" + mergedCSV(), filename = "intelligentrix_corpus_fusionne.csv";
  try {
    const blob = new Blob([data], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  } catch {}
});
$("btnCopyMerged").addEventListener("click", async e => {
  if (!MERGE) return; const b = e.currentTarget, old = b.textContent;
  try { await navigator.clipboard.writeText(mergedCSV()); b.textContent = t("m.copied"); } catch { b.textContent = t("m.copyFail"); }
  setTimeout(() => b.textContent = old, 1600);
});

/* ---------- publications rendering ---------- */
function hIndex(works) {
  const c = works.map(w => w.cites).sort((a, b) => b - a);
  let h = 0; while (h < c.length && c[h] >= h + 1) h++;
  let g = 0, sum = 0; for (let i = 0; i < c.length; i++) { sum += c[i]; if (sum >= (i + 1) * (i + 1)) g = i + 1; }
  return { h, g, capped: h === c.length && c.length >= 200 };
}
function axisCommon(th) {
  return { axisLine: { lineStyle: { color: th.line } }, axisTick: { show: false },
    axisLabel: { color: th.muted, fontFamily: th.mono, fontSize: 11 }, splitLine: { lineStyle: { color: th.line, type: [3, 3] } } };
}
const tip = th => ({ backgroundColor: th.surface, borderColor: th.line, textStyle: { color: th.ink, fontSize: 12 } });
const labelMain = () => DATA.main ? describe(DATA.main) : (FILES.length > 1 ? t("scope.files", { n: FILES.length }) : (FILES[0] ? FILES[0].name : ""));

function renderYears(th) {
  if (!DATA.years.length) { noChart("cYears", t("na.years")); return; }
  const c = chart("cYears"); if (!c) return;
  const [y1, y2] = DATA.range;
  const ys = []; for (let y = y1; y <= y2; y++) ys.push(y);
  const m1 = new Map(DATA.years), m2 = DATA.years2 ? new Map(DATA.years2) : null;
  const patMap = PAT && PAT.byYear ? new Map(PAT.byYear) : null;
  const series = [{ name: labelMain(), type: "bar", barMaxWidth: 26,
    data: ys.map(y => ({ value: m1.get(y) || 0, itemStyle: { color: th.accent, opacity: y === CUR_YEAR ? 0.4 : 1, borderRadius: [2, 2, 0, 0] } })) }];
  if (m2) series.push({ name: describe(DATA.cmp), type: "line", smooth: 0.25, symbolSize: 5, lineStyle: { width: 2, color: th.ink }, itemStyle: { color: th.ink }, data: ys.map(y => m2.get(y) || 0) });
  if (patMap) series.push({ name: t("ser.patents"), type: "line", yAxisIndex: 1, smooth: 0.25, symbolSize: 5, lineStyle: { width: 2, color: th.ochre, type: "dashed" }, itemStyle: { color: th.ochre }, data: ys.map(y => patMap.has(y) ? patMap.get(y) : null) });
  const ax = axisCommon(th);
  c.setOption({
    animationDuration: 500, textStyle: { fontFamily: th.body },
    grid: { left: 8, right: patMap ? 8 : 16, top: 36, bottom: 8, containLabel: true },
    legend: { top: 0, left: 0, textStyle: { color: th.ink, fontSize: 12 }, itemWidth: 14, itemHeight: 8 },
    tooltip: { trigger: "axis", ...tip(th), valueFormatter: v => v == null ? "—" : fmt(v) },
    xAxis: { type: "category", data: ys, ...ax, splitLine: { show: false } },
    yAxis: [{ type: "value", name: t("ser.pubs"), nameTextStyle: { color: th.muted, align: "left" }, ...ax, axisLine: { show: false }, axisLabel: { ...ax.axisLabel, formatter: v => fmt(v) } },
      ...(patMap ? [{ type: "value", name: t("ser.patents"), nameTextStyle: { color: th.ochre, align: "right" }, ...ax, splitLine: { show: false }, axisLine: { show: false }, axisLabel: { ...ax.axisLabel, color: th.ochre, formatter: v => fmt(v) } }] : [])],
    series
  }, true);
}

let mapClickBound = false;
function renderMap(th) {
  const sel = new Set(DATA.selected);
  const hasSel = sel.size > 0 && DATA.world;
  $("mapSeg").hidden = !hasSel;
  const view = hasSel ? VIEW : "dist";
  document.querySelectorAll("#mapSeg button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.view === VIEW)));
  const names = DATA.selected.map(cname).join(" + ");
  const collab = DATA.intl != null && DATA.total ? t("map.collab", { p: pct(DATA.intl / DATA.total) }) : "";
  let rows, denom, note;
  if (view === "world") {
    rows = DATA.world.list; denom = DATA.world.total || rows.reduce((a, r) => a + r[1], 0);
    $("mapTitle").textContent = t("map.world");
    note = t("map.noteWorld", { subj: DATA.main.q ? t("d.q", { q: DATA.main.q }) : t("map.allPubs"), y1: DATA.range[0], y2: DATA.range[1] }) + collab;
  } else if (view === "partners") {
    rows = (DATA.countries || []).filter(([c]) => !sel.has(c)); denom = DATA.total;
    $("mapTitle").textContent = t("map.partners", { names });
    note = t("map.notePartners", { names }) + collab;
  } else {
    rows = DATA.countries; denom = DATA.total;
    $("mapTitle").textContent = t("map.dist");
    note = rows ? t("map.noteDist") + collab + (DATA.mode === "file" ? "" : t("map.clickHint")) : "";
  }
  $("mapSrc").textContent = DATA.mode === "file" ? t("map.srcFile") : t("map.srcLive");
  $("mapNote").textContent = note;
  const tb = $("tCountries").tBodies[0];
  tb.className = DATA.mode === "file" ? "" : "click";
  if (!rows || !rows.length) {
    LAST_ROWS = [];
    tb.innerHTML = `<tr><td colspan="4" class="note">${esc(DATA.mode === "file" ? t("map.noAffil") : t("map.noCountry"))}</td></tr>`;
    noChart("cMap", DATA.mode === "file" ? t("map.noAffilMap") : t("map.noData"));
    return;
  }
  rows = rows.slice().sort((a, b) => b[1] - a[1]); LAST_ROWS = rows.map(r => [...r, denom]);
  const max = rows[0][1];
  tb.innerHTML = rows.slice(0, 80).map(([c, n], i) => `<tr data-code="${c}" class="${sel.has(c) ? "sel" : ""}"><td class="rank">${i + 1}</td><td>${esc(cname(c))}<div class="bar"><i style="width:${(n / max * 100).toFixed(1)}%"></i></div></td><td class="n">${fmt(n)}</td><td class="n">${pct(n / denom)}</td></tr>`).join("");
  const mn = mapName();
  if (!mn) { noChart("cMap", t("map.noBase")); return; }
  const c = chart("cMap"); if (!c) return;
  const data = rows.map(([cc, n], i) => {
    const d = { name: geoName(cc), value: Math.log10(n + 1), raw: n, code: cc, rank: i + 1 };
    if (sel.has(cc)) d.itemStyle = { borderColor: th.ochre, borderWidth: 2 };
    if (cc === "MA") d.itemStyle = { ...(d.itemStyle || {}), borderWidth: sel.has(cc) ? 2 : 0 };
    return d;
  });
  if (view === "partners") DATA.selected.forEach(cc => data.push({ name: geoName(cc), value: NaN, raw: null, code: cc, self: true, itemStyle: { areaColor: th.ochre, borderWidth: cc === "MA" ? 0 : 0.6 } }));
  if (!data.some(d => d.code === "MA")) data.push({ name: "Morocco", value: NaN, code: "MA", raw: null, itemStyle: { borderWidth: 0 } });
  const maxLog = Math.max(1, ...data.filter(d => !isNaN(d.value)).map(d => d.value));
  c.setOption({
    tooltip: { trigger: "item", ...tip(th), formatter: p => {
      const d = p.data; if (!d || !d.code) return esc(p.name);
      if (d.self) return `<b>${esc(cname(d.code))}</b><br>${esc(t("tip.selected"))}`;
      if (d.raw == null) return `<b>${esc(cname(d.code))}</b><br>${esc(t("tip.none"))}`;
      return `<b>${esc(cname(d.code))}</b>${view === "world" ? " · " + ordinal(d.rank) : ""}<br>${esc(t("tip.pubs", { n: fmt(d.raw), p: pct(d.raw / denom) }))}`;
    } },
    visualMap: { min: 0, max: maxLog, left: 0, bottom: 0, orient: "horizontal", itemWidth: 10, itemHeight: 120, calculable: false,
      text: [fmt(Math.pow(10, maxLog)), "1"], textStyle: { color: th.muted, fontFamily: th.mono, fontSize: 11 },
      inRange: { color: [th.soft, th.accent, th.accent2] }, outOfRange: { color: th.line } },
    series: [{ type: "map", map: mn, roam: true, scaleLimit: { min: 1, max: 8 }, top: 10, bottom: 30,
      itemStyle: { areaColor: th.line, borderColor: th.surface, borderWidth: 0.6 },
      emphasis: { label: { show: false }, itemStyle: { areaColor: th.ochre } }, select: { disabled: true }, data }]
  }, true);
  if (!mapClickBound) { mapClickBound = true; c.on("click", p => { const cc = (p.data && p.data.code) || GEO2ISO[p.name]; if (cc && DATA && DATA.mode !== "file") focusCountry(unify(cc)); }); }
}
$("tCountries").tBodies[0].addEventListener("click", e => {
  const tr = e.target.closest("tr[data-code]"); if (!tr || !DATA || DATA.mode === "file") return;
  focusCountry(tr.dataset.code);
});
document.querySelectorAll("#mapSeg button").forEach(b => b.addEventListener("click", () => { VIEW = b.dataset.view; if (charts.cMap) charts.cMap.clear(); renderMap(T()); }));

function hbar(id, rows, th, color, naMsg) {
  if (!rows || !rows.length) { noChart(id, naMsg || t("na.default")); return; }
  const c = chart(id); if (!c) return;
  const r = rows.slice().reverse();
  const ax = axisCommon(th);
  c.setOption({
    animationDuration: 500, grid: { left: 8, right: 56, top: 4, bottom: 4, containLabel: true },
    tooltip: { trigger: "axis", axisPointer: { type: "shadow" }, ...tip(th), valueFormatter: v => fmt(v) },
    xAxis: { type: "value", show: false },
    yAxis: { type: "category", data: r.map(d => d[0]), ...ax, axisLine: { show: false },
      axisLabel: { color: th.ink, fontFamily: th.body, fontSize: 12, width: 210, overflow: "truncate" } },
    series: [{ type: "bar", data: r.map(d => d[1]), barMaxWidth: 16, itemStyle: { color, borderRadius: [0, 2, 2, 0] },
      label: { show: true, position: "right", color: th.muted, fontFamily: th.mono, fontSize: 11, formatter: p => fmt(p.value) } }]
  }, true);
}
function renderOA(th) {
  if (!DATA.oa) { $("oaBox").innerHTML = `<div class="na">${esc(t("na.oa"))}</div>`; $("kOA").textContent = "—"; return; }
  const order = ["diamond", "gold", "hybrid", "green", "bronze", "closed"];
  const colors = { diamond: th.accent2, gold: th.ochre, hybrid: th.accent, green: th.good, bronze: th.muted, closed: th.line };
  const m = new Map(DATA.oa); const sum = [...m.values()].reduce((a, b) => a + b, 0) || 1;
  $("oaBox").innerHTML = `<div class="oabar">${order.filter(k => m.get(k)).map(k => `<span title="${esc(t("oa." + k))} : ${fmt(m.get(k))}" style="width:${(m.get(k) / sum * 100).toFixed(2)}%;background:${colors[k]}"></span>`).join("")}</div>` +
    `<div class="legend" style="margin-top:10px">${order.filter(k => m.get(k)).map(k => `<span><b style="background:${colors[k]}"></b>${esc(t("oa." + k))} <span class="mono">${pct(m.get(k) / sum)}</span></span>`).join("")}</div>`;
  $("kOA").textContent = pct((sum - (m.get("closed") || 0)) / sum);
}
function renderTables() {
  const file = DATA.mode === "file";
  $("srcSources").textContent = file ? t("src.file") : "OpenAlex";
  $("srcWorks").textContent = file ? t("src.file") : "OpenAlex";
  const max = DATA.sources.length ? DATA.sources[0][1] : 1;
  $("tSources").tBodies[0].innerHTML = DATA.sources.map(([n, c], i) => `<tr><td class="rank">${i + 1}</td><td>${esc(n)}<div class="bar"><i style="width:${(c / max * 100).toFixed(1)}%"></i></div></td><td class="n">${fmt(c)}</td></tr>`).join("") || `<tr><td colspan="3" class="note">${esc(t("na.sources"))}</td></tr>`;
  $("tWorks").tBodies[0].innerHTML = DATA.works.slice(0, 50).map((w, i) => {
    const link = w.doi ? `<a href="${esc(w.doi)}" target="_blank" rel="noopener">${esc(w.title)}</a>` : esc(w.title);
    const au = w.authors.join(", ") + (w.more ? t("w.more", { n: w.more }) : "");
    const bases = w.bases ? `<span class="pill">${esc(w.bases.join(" · "))}</span>` : "";
    return `<tr><td class="rank">${i + 1}</td><td class="w-title">${link}${w.isOa ? `<span class="pill oa">${esc(t("w.oa"))}</span>` : ""}${bases}<div class="w-meta">${esc(au)}${w.source ? " · <i>" + esc(w.source) + "</i>" : ""}</div></td><td class="n">${w.year ?? "—"}</td><td class="n">${fmt(w.cites)}</td></tr>`;
  }).join("") || `<tr><td colspan="4" class="note">${esc(t("na.works"))}</td></tr>`;
}
function renderKPIs() {
  const file = DATA.mode === "file";
  $("scope").innerHTML = file ? t("scope.file", { name: esc(labelMain()) })
    : t("scope.live", { a: esc(describe(DATA.main)), cmp: DATA.cmp ? t("scope.cmp", { b: esc(describe(DATA.cmp)) }) : "", y1: DATA.range[0], y2: DATA.range[1] });
  $("kPubs").textContent = fmt(DATA.total);
  $("kPubsS").textContent = `${DATA.range[0]}–${DATA.range[1]}`;
  const hi = hIndex(DATA.works);
  if (DATA.hExact != null) { $("kH").textContent = fmt(DATA.hExact); $("kHS").textContent = t("k.hAll"); }
  else { $("kH").textContent = (hi.capped ? "≥ " : "") + fmt(hi.h); $("kHS").textContent = file ? t("k.g", { g: hi.g }) : hi.capped ? t("k.hWait") : t("k.hCorpus"); }
  $("kCit").textContent = fmt(DATA.works.reduce((a, w) => a + w.cites, 0));
  $("kCitS").textContent = file ? t("k.citFile") : (DATA.total > 200 ? t("k.citTop") : t("k.citAll"));
  // citations per publication: exact when every publication is known, otherwise estimated on a random sample
  const allKnown = file || DATA.demo || DATA.total <= DATA.works.length;
  if (allKnown) { $("kCpp").textContent = fmt1(DATA.works.reduce((a, w) => a + w.cites, 0) / (DATA.works.length || 1)); $("kCppS").textContent = t("k.cppAll"); }
  else if (DATA.cpp) { $("kCpp").textContent = "≈ " + fmt1(DATA.cpp.v); $("kCppS").textContent = t("k.cppEst", { n: fmt(DATA.cpp.n) }); }
  else { $("kCpp").textContent = "…"; $("kCppS").textContent = t("k.cppWait"); }
  const box = $("kRankBox");
  if (DATA.selected.length === 1 && DATA.world) {
    const list = DATA.world.list, cc = DATA.selected[0], idx = list.findIndex(r => r[0] === cc);
    box.classList.add("is-rank"); $("kRankK").textContent = t("k.rank");
    $("kRank").innerHTML = idx >= 0 ? ordinal(idx + 1) : "—";
    $("kRankS").textContent = idx >= 0 && DATA.world.total ? t("k.rankShare", { p: pct(list[idx][1] / DATA.world.total) }) : t("k.rankOf", { n: list.length });
  } else if (DATA.selected.length > 1 && DATA.world) {
    box.classList.add("is-rank"); $("kRankK").textContent = t("k.worldShare");
    $("kRank").textContent = DATA.world.total ? pct(DATA.total / DATA.world.total) : "—";
    $("kRankS").textContent = t("k.worldShareS");
  } else {
    box.classList.remove("is-rank"); $("kRankK").textContent = t("k.countries");
    $("kRank").textContent = DATA.countries ? fmt(DATA.countries.length) : "—";
    $("kRankS").textContent = DATA.countries ? t("k.countriesS") : t("k.noAffil");
  }
}
function renderMetrics() {
  const p = $("metricsPanel");
  if (DATA.mode !== "file") { p.hidden = true; return; }
  p.hidden = false; $("metricsSrc").textContent = t("p.metricsSrc");
  const hi = hIndex(DATA.works), cites = DATA.works.reduce((a, w) => a + w.cites, 0);
  const span = Math.max(1, CUR_YEAR - DATA.range[0] + 1), cited = DATA.works.filter(w => w.cites > 0).length;
  const items = [
    [t("mt.h"), hi.h, t("mt.hS")], [t("mt.g"), hi.g, t("mt.gS")],
    [t("mt.m"), fmt1(hi.h / span), t("mt.mS", { n: span, y: DATA.range[0] })],
    [t("mt.cpp"), fmt1(cites / (DATA.total || 1)), t("mt.cppS")], [t("mt.cpy"), fmt(cites / span), t("mt.cpyS")],
    [t("mt.cited"), pct(cited / (DATA.total || 1)), t("mt.citedS", { a: fmt(cited), b: fmt(DATA.total) })],
    [t("mt.apa"), fmt1(DATA.authorsAvg), t("mt.apaS")],
    [t("mt.intl"), DATA.intl != null ? pct(DATA.intl / (DATA.total || 1)) : "—", t("mt.intlS")]
  ];
  $("metrics").innerHTML = items.map(([k, v, s]) => `<div><span class="k">${esc(k)}</span><span class="v">${esc(v)}</span><span class="s">${esc(s)}</span></div>`).join("");
}
function renderAll() {
  sumClear("pub", DATA);
  if (!DATA) return;
  const th = T(), file = DATA.mode === "file";
  $("srcYears").textContent = file ? t("src.file") : "OpenAlex";
  $("yearsNote").hidden = DATA.range[1] !== CUR_YEAR;
  $("instNote").hidden = !DATA.selected.length;
  $("instPanel").hidden = file; $("fieldsPanel").hidden = file;
  $("srcOA").textContent = file ? t("src.file") : "OpenAlex · Unpaywall";
  renderMerge(); renderKPIs(); renderMetrics(); renderYears(th); renderMap(th);
  if (!file) { hbar("cInst", DATA.inst, th, th.accent, t("na.inst")); hbar("cFields", DATA.fields, th, th.accent2, t("na.fields")); }
  renderTables(); renderOA(th);
  renderNet("pub");
}

/* ---------- selected countries (chips) ---------- */
function makeChips(boxId, inputId, getList, setList, opts) {
  const nameOf = (opts && opts.name) || cname, resolve = (opts && opts.resolve) || resolveCountryInput;
  const phEmpty = (opts && opts.ph) || "ph.country";
  const draw = () => {
    const box = $(boxId), input = $(inputId);
    box.querySelectorAll(".chip").forEach(n => n.remove());
    getList().forEach(c => {
      const el = document.createElement("span"); el.className = "chip";
      el.innerHTML = `${esc(nameOf(c))}<button type="button" aria-label="${esc(t("imp.remove"))} ${esc(nameOf(c))}">×</button>`;
      el.querySelector("button").addEventListener("click", () => { setList(getList().filter(x => x !== c)); draw(); });
      box.insertBefore(el, input);
    });
    input.placeholder = getList().length ? t("ph.countryMore") : t(phEmpty);
  };
  const add = () => {
    const c = resolve($(inputId).value); if (!c) return false;
    const u = unify(c); if (!getList().includes(u)) setList([...getList(), u]);
    $(inputId).value = ""; draw(); return true;
  };
  $(inputId).addEventListener("change", add);
  $(inputId).addEventListener("keydown", e => {
    if (e.key === "Enter" && $(inputId).value.trim()) { e.preventDefault(); if (!add()) setStatus("err", t("err.country")); }
    if (e.key === "Backspace" && !$(inputId).value && getList().length) { setList(getList().slice(0, -1)); draw(); }
  });
  $(boxId).addEventListener("click", e => { if (e.target === $(boxId)) $(inputId).focus(); });
  return { draw, add };
}
const pubChips = makeChips("chips", "cInput", () => SELECTED, v => { SELECTED = v; });
function focusCountry(cc) {
  if (SELECTED.length === 1 && SELECTED[0] === cc) return;
  SELECTED = [cc]; VIEW = "world"; pubChips.draw(); run();
}

/* ---------- live search ---------- */
function state() {
  let y1 = parseInt($("y1").value, 10) || 2005, y2 = parseInt($("y2").value, 10) || CUR_YEAR;
  y2 = Math.min(Math.max(y2, 1900), CUR_YEAR); y1 = Math.min(Math.max(y1, 1900), y2);
  const c2 = resolveCountryInput($("c2").value);
  return { q: $("q").value.trim(), q2: $("q2").value.trim(), countries: SELECTED.slice(), c2: c2 ? unify(c2) : "", y1, y2, type: $("type").value, oa: $("oaOnly").checked };
}
const liveKey = s => JSON.stringify([s.q.toLowerCase(), s.q2.toLowerCase(), s.countries, s.c2, s.y1, s.y2, s.type, s.oa]);
async function run(force) {
  if (MODE !== "live") return;
  if ($("cInput").value.trim()) pubChips.add();
  const s = state();
  if ($("c2").value.trim() && !s.c2) { setStatus("err", t("err.c2")); return; }
  store.set("last", JSON.stringify(s));
  const my = ++inflight;
  $("go").disabled = true; $("grid").classList.add("loading");
  setStatus("", t("st.querying"));
  let demo = false, err = null;
  try {
    setProgress(-1); pubBusy(true);
    const [d] = await Promise.allSettled([fetchLive(s, force)]);
    if (my !== inflight || MODE !== "live") return;
    let stale = null;
    if (d.status === "fulfilled") {
      DATA = d.value; PAT = null;
      if (DATA.staleAt) stale = { t: DATA.staleAt };
      else LG.set("live", liveKey(s), DATA, 5);
    } else {
      // OpenAlex does not answer: the last results saved for this exact search, with their date
      const hit = LG.get("live", liveKey(s), k => k === liveKey(s));
      if (hit) { DATA = hit.d; PAT = null; stale = { t: hit.t, msg: d.reason && d.reason.message }; }
      else {
        if (d.reason && d.reason.fatal) throw d.reason;
        const ex = demoData(s); DATA = ex.d; DATA.demo = true; PAT = ex.pat; demo = true;
      }
    }
    const bn = $("demoBanner");
    if (stale) {
      bn.innerHTML = esc(t("stale.banner", { src: "OpenAlex", date: fmtWhen(stale.t) })) + ` <button class="go" type="button" id="lRetry">${esc(t("poff.retry"))}</button>`;
      $("lRetry").addEventListener("click", () => run(true));
    } else if (demo) bn.innerHTML = t("demo.banner");
    bn.hidden = !demo && !stale; bn.classList.toggle("err", !!stale); $("fileBanner").hidden = true;
    renderAll();
    $("updated").textContent = stale ? fmtWhen(stale.t) : now();
    if (stale) setStatus("err", t("stale.status", { src: "OpenAlex", date: fmtWhen(stale.t) }));
    else if (demo) setStatus("demo", t("st.demo"));
    else setStatus("live", t("st.live"));
    if (!demo && !stale) { checkBudget(); refineH(DATA, force); refineCpp(DATA, force); }
    else if (stale && !DATA.cpp) { $("kCpp").textContent = "—"; $("kCppS").textContent = ""; }
  } catch (e) { setStatus("err", e.message); }
  finally { if (my === inflight) { $("go").disabled = false; $("grid").classList.remove("loading"); setProgress(null); pubBusy(false); } }
}
/* Exact h-index of the whole corpus: the 200 most cited works only give "≥ 200" for large corpora,
   so the h-index is found by binary search on OpenAlex counts (h = largest h with at least h works cited ≥ h times). */
async function refineH(d, force) {
  if (!d || d.mode !== "live" || !d.filter) return;
  const c = d.works.map(w => w.cites).sort((a, b) => b - a);
  if (c.length < 200 || c[199] < 200) return;
  let lo = 200, hi = Math.min(c[0], d.total || c[0]);
  try {
    while (lo < hi) {
      const mid = Math.floor((lo + hi + 1) / 2);
      const j = await getJSON(oaURL("/works", { filter: d.filter + ",cited_by_count:>" + (mid - 1), per_page: 1, select: "id" }), force);
      if (DATA !== d) return;
      if (((j.meta && j.meta.count) || 0) >= mid) lo = mid; else hi = mid - 1;
    }
    d.hExact = lo; if (DATA === d && MODE === "live") renderKPIs();
  } catch { if (DATA === d) { $("kHS").textContent = t("k.hCorpus"); } }
}
/* Average citations per publication for large corpora: OpenAlex random sample of up to 1,000 publications
   (same filter, fixed seed so the figure is stable from one visit to the next). */
async function refineCpp(d, force) {
  if (!d || d.mode !== "live" || !d.filter || d.total <= d.works.length) return;
  const n = Math.min(1000, d.total), c = [];
  try {
    for (let page = 1; c.length < n; page++) {
      const j = await getJSON(oaURL("/works", { filter: d.filter, sample: n, seed: 42, per_page: 200, page, select: "cited_by_count" }), force);
      if (DATA !== d) return;
      const r = j.results || []; if (!r.length) break;
      c.push(...r.map(x => x.cited_by_count || 0));
    }
    if (!c.length) throw new Error("empty");
    d.cpp = { v: c.reduce((a, b) => a + b, 0) / c.length, n: c.length };
    if (DATA === d && MODE === "live") renderKPIs();
  } catch { if (DATA === d) { $("kCpp").textContent = "—"; $("kCppS").textContent = ""; } }
}
async function checkBudget() {
  $("budget").textContent = "";
  const via = cfg.viaWorker && cfg.worker;
  if (!via && !cfg.key) { $("budget").textContent = t("bud.none"); return; }
  if (via) $("budget").textContent = t("bud.proxy");
  try {
    const r = await fetch(via ? cfg.worker + "/openalex/rate-limit" : "https://api.openalex.org/rate-limit?api_key=" + encodeURIComponent(cfg.key));
    if (!r.ok) return;
    const j = await r.json(); const rl = j.rate_limit || {};
    if (rl.daily_remaining_usd != null) $("budget").innerHTML = t("bud.left", { v: Number(rl.daily_remaining_usd).toFixed(3) });
  } catch {}
}

/* ======================================================================
   PATENTS TAB
   ====================================================================== */
const normCode = s => String(s || "").toUpperCase().replace(/\s+/g, "");
const CLSMAP = new Map(CLS.map(r => [normCode(r[0]), r]));
function clsLabel(sym) {
  const s = normCode(sym);
  for (let k = s.length; k >= 1; k--) { const r = CLSMAP.get(s.slice(0, k)); if (r) return LANG === "fr" ? r[1] : r[2]; }
  return "";
}
const rollup = (sym, level) => { const s = normCode(sym); if (level === "subclass") return s.slice(0, 4); if (level === "group") return s.split("/")[0]; return s; };
const officeName = c => (I18N[LANG]["off." + c] || I18N.fr["off." + c]) ? t("off." + c) : cname(c);
let PSEL = [], PDATA = null, PVIEW = "applicant", PLEVEL = "subclass", pinflight = 0, LAST_PROWS = [], pMapBound = false, pCodesBound = false;
/* Jurisdictions: countries + regional and international offices */
const REGIONAL = ["EP", "WO", "EA", "AP", "OA", "GC"];
function resolveOffice(v) {
  const s = String(v || "").trim(); if (!s) return null;
  const up = s.toUpperCase();
  if (REGIONAL.includes(up)) return up;
  const n = norm(s);
  for (const c of REGIONAL) for (const l of ["fr", "en"]) { const name = I18N[l]["off." + c]; if (name && norm(name) === n) return c; }
  if (/(office europeen|european patent|^oeb$|^epo$)/.test(n)) return "EP";
  if (/(ompi|wipo|pct)/.test(n)) return "WO";
  return resolveCountryInput(s);
}
const patChips = makeChips("pchips", "pcInput", () => PSEL, v => { PSEL = v; }, { name: c => officeName(c), resolve: resolveOffice, ph: "ph.juris" });

function pstate() {
  let y1 = parseInt($("py1").value, 10) || 2005, y2 = parseInt($("py2").value, 10) || CUR_YEAR;
  y2 = Math.min(Math.max(y2, 1900), CUR_YEAR); y1 = Math.min(Math.max(y1, 1900), y2);
  const raw = $("pcls").value.split(/[,;]+/).map(normCode).filter(Boolean);
  const codes = raw.filter(c => /^[A-HY](\d{1,2}([A-Z](\d{1,4}(\/\d{1,6})?)?)?)?$/.test(c));
  return { q: $("pq").value.trim(), applicant: $("pap").value.trim(), codes, bad: raw.filter(c => !codes.includes(c)), clsType: $("pclsType").value, countries: PSEL.slice(), y1, y2 };
}
function patURL(ps, extra) {
  const u = new URL(cfg.worker + "/patents");
  u.searchParams.set("q", ps.q); u.searchParams.set("from", ps.y1); u.searchParams.set("to", ps.y2); u.searchParams.set("detail", "1");
  if (ps.applicant) u.searchParams.set("applicant", ps.applicant);
  if (ps.codes.length) { u.searchParams.set("cls", ps.codes.join(",")); u.searchParams.set("clsType", ps.clsType); }
  if (ps.countries.length) u.searchParams.set("juris", expand(ps.countries).join(","));
  Object.entries(extra || {}).forEach(([k, v]) => u.searchParams.set(k, v));
  return u.toString();
}
async function patCall(url) {
  const r = await fetch(url);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || t("err.http", { src: "Proxy", code: r.status }));
  return j;
}
/* The EPO accepts about 30 searches per minute: the site asks for at most 25 new ones per minute,
   in batches, and the proxy caches every count. Data is displayed as it arrives. */
let OPS_RATE = 25;
let opsWin = { t0: 0, used: 0 };
function opsBudget() { const n = Date.now(); if (n - opsWin.t0 > 60000) opsWin = { t0: n, used: 0 }; return Math.max(0, OPS_RATE - opsWin.used); }
/* The EPO reports its state in every response, e.g. "busy (… search=green:15)": the site follows that pace. */
function opsAdapt(throttle) {
  const m = /search=(\w+):(\d+)/.exec(throttle || ""); if (!m) return;
  const color = m[1], n = parseInt(m[2], 10);
  const factor = color === "green" ? 1 : color === "yellow" ? 0.6 : color === "red" ? 0.3 : 0;
  OPS_RATE = Math.max(3, Math.min(25, Math.floor(n * factor) - 1));   // "black": one-minute pause below, then a slow restart
  if (color === "black") opsWin = { t0: Date.now(), used: 999 };
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function fetchPat(ps, isCurrent, onPartial) {
  const years = new Map(), offices = new Map(), warnings = new Set();
  let queue = [{ part: "years" }, { part: "sample" }], range = null, first = true, rounds = 0, info = null, sampleRecs = null;
  let total = (ps.y2 - Math.max(ps.y1, ps.y2 - 19) + 1) + 1 + (ps.countries.length ? expand(ps.countries).length : 100);
  const snapshot = complete => {
    const by = [...years.entries()].filter(e => e[1] != null).sort((a, b) => a[0] - b[0]);
    const ss = sampleRecs ? sampleStats(sampleRecs.map(r => ({ ...r, live: true })), ps) : { byApplicantCountry: null, byOrigin: null, topApplicants: [], topCodes: null, legal: null, top: null, records: null, sampleN: 0 };
    return { source: "epo", unit: t("unit.epo"), range, byYear: by, total: by.reduce((a, e) => a + e[1], 0),
      byOffice: [...offices.entries()].filter(e => e[1] != null), byProtection: null, ...ss, legal: null, sampleLoading: !sampleRecs,
      warnings: [...warnings], complete, done: years.size + offices.size + (sampleRecs ? 1 : 0), expected: total,
      yearsDone: !queue.some(q => q.part === "years"), officesDone: !queue.some(q => q.part === "offices"),
      officesN: offices.size, officesExpected: total - (range ? range[1] - range[0] + 1 : 0) - 1, officesZero: [...offices.values()].filter(n => n === 0).length };
  };
  while (queue.length && rounds < 60) {
    if (!isCurrent()) return null;
    let budget = opsBudget();
    if (budget <= 0) {
      const s = Math.ceil((60000 - (Date.now() - opsWin.t0)) / 1000);
      onPartial(snapshot(false), s);
      await sleep(Math.max(1, s) * 1000); continue;
    }
    const job = queue[0];
    const j = await patCall(patURL(ps, { part: job.part, max: Math.min(10, budget), ...(job.offices ? { offices: job.offices.join(",") } : {}) }));
    if (j.source !== "epo") return j;                // Lens: complete answer in one call
    info = j; rounds++;
    opsWin.used += j.fetched || 0;
    opsAdapt(j.throttle);
    (j.warnings || []).forEach(w => warnings.add(w));
    if (j.part === "years") { range = j.range; (j.byYear || []).forEach(([y, n]) => years.set(y, n)); }
    else if (j.part === "sample") { if (j.sample) sampleRecs = j.sample.records || []; else if (!(j.pending || []).length) sampleRecs = []; }
    else (j.byOffice || []).forEach(([c, n]) => offices.set(c, n));
    if (first) {
      first = false;
      const list = ps.countries.length ? expand(ps.countries) : (j.worldOffices || []);
      for (let i = 0; i < list.length; i += 15) queue.push({ part: "offices", offices: list.slice(i, i + 15) });
      total = (j.range ? j.range[1] - j.range[0] + 1 : 0) + 1 + list.length;
    }
    if (!(j.pending || []).length) queue.shift();
    const complete = !queue.length;
    onPartial(snapshot(complete), j.retryAfter || 0);
    if (j.retryAfter && !complete) await sleep(j.retryAfter * 1000);
  }
  if (!isCurrent()) return null;
  return snapshot(!queue.length);
}
const DEMO_SYMS = ["Y02E10/549","H10K30/50","H10K85/50","H10K30/10","H01L31/0256","H10K71/12","H01G9/2009","C07F7/24","H02S40/38","B82Y30/00","H10K30/40","H01L31/18","H10K30/88","C09K11/66","H10K50/11","Y02P70/50","H01M10/0525","G06N3/08","A61K9/00","H04W72/04"];
function patDemo(ps) {
  const rnd = seeded(ps.q + ps.codes.join("") + ps.countries.join(""));
  const k = (ps.q ? 1 : 6) * (ps.codes.length ? 0.6 : 1) * (ps.countries.length ? 0.08 : 1);
  const byYear = [];
  for (let y = ps.y1; y <= ps.y2; y++) {
    const x = (y - ps.y1) / Math.max(1, ps.y2 - ps.y1);
    let v = k * 2600 / (1 + Math.exp(-8 * (x - 0.62))) * (0.88 + rnd() * 0.24);
    if (y === CUR_YEAR) v *= 0.55; else if (y === CUR_YEAR - 1) v *= 0.82;
    byYear.push([y, Math.round(v + 3)]);
  }
  const total = byYear.reduce((a, d) => a + d[1], 0);
  const share = list => list.map(([c, w]) => [c, Math.round(total * w * (0.85 + rnd() * 0.3))]).sort((a, b) => b[1] - a[1]);
  const byOffice = share([["CN",.48],["US",.12],["WO",.11],["KR",.08],["JP",.07],["EP",.05],["DE",.015],["IN",.015],["GB",.008],["FR",.007],["CA",.007],["AU",.006],["TW",.006],["BR",.003],["ES",.002],["MA",.0008]]);
  let byApplicantCountry = share([["CN",.5],["US",.11],["JP",.08],["KR",.08],["DE",.03],["GB",.015],["CH",.015],["FR",.012],["CA",.01],["NL",.009],["TW",.009],["IN",.008],["SA",.006],["SE",.005],["IT",.005],["AU",.005],["ES",.004],["SG",.004],["IL",.003],["BR",.002],["MA",.001],["EG",.001]]);
  if (ps.countries.length) byApplicantCountry = ps.countries.map(c => [c, Math.round(total / ps.countries.length)]);
  let syms = DEMO_SYMS;
  if (ps.codes.length) {
    const hit = DEMO_SYMS.filter(s => ps.codes.some(c => s.startsWith(c)));
    syms = hit.length ? hit : ps.codes.flatMap(c => c.includes("/") ? [c, c + "1", c + "2", c + "4"] : c.length >= 4 ? ["10/00","30/10","30/50","50/80","71/12","85/50"].map(g => c.slice(0, 4) + (c.length > 4 ? c.slice(4) : g.split("/")[0]) + "/" + g.split("/")[1]) : DEMO_SYMS);
  }
  const topCodes = syms.map((sym, i) => [sym, Math.round(total * 0.4 / (1 + i * 0.35) * (0.8 + rnd() * 0.4))]).sort((a, b) => b[1] - a[1]);
  const legal = [["ACTIVE",.36],["PENDING",.24],["INACTIVE",.22],["EXPIRED",.09],["DISCONTINUED",.09]].map(([c, w]) => [c, Math.round(total * w)]);
  const topApplicants = Array.from({ length: 12 }, (_, i) => [t("ex.applicant", { x: L(i) }), Math.round(total * 0.03 / (1 + i * 0.3))]);
  const top = Array.from({ length: 20 }, (_, i) => ({ title: t("ex.patent", { n: i + 1 }), number: "XX" + (1000000 + Math.floor(rnd() * 8999999)) + "A1",
    date: `${ps.y1 + Math.floor(rnd() * (ps.y2 - ps.y1 + 1))}-0${1 + Math.floor(rnd() * 9)}-15`, applicants: [t("ex.applicant", { x: L(i % 12) })], cites: Math.round(600 / Math.pow(i + 1, 0.7)), url: null }));
  return { source: "demo", unit: t("unit.demo"), total, byYear, byOffice, byApplicantCountry, topApplicants, topCodes, legal, top, warnings: [] };
}
/* Last patent server responses, kept in this browser in case it stops responding */
const PCACHE_KEY = "patcache";
const pKey = ps => JSON.stringify([ps.q.toLowerCase(), (ps.applicant || "").toLowerCase(), ps.codes, ps.clsType, ps.countries || [], ps.y1, ps.y2]);
function pCacheRead() { try { return JSON.parse(store.get(PCACHE_KEY, "null")) || { entries: {}, last: null }; } catch { return { entries: {}, last: null }; } }
function pCacheSave(ps, d) {
  const c = pCacheRead(), k = pKey(ps);
  c.entries[k] = { t: Date.now(), ps, d }; c.last = k;
  const keys = Object.keys(c.entries).sort((a, b) => c.entries[b].t - c.entries[a].t);
  keys.slice(12).forEach(x => delete c.entries[x]);
  store.set(PCACHE_KEY, JSON.stringify(c));
}
function pCacheFind(ps) { const c = pCacheRead(); return c.entries[pKey(ps)] || (c.last && c.entries[c.last]) || null; }
const pWhat = ps => [ps.q ? t("d.q", { q: ps.q }) : "", ps.codes.length ? `${ps.clsType === "ipc" ? t("opt.ipc") : "CPC"} ${ps.codes.join(", ")}` : "",
  ps.applicant ? t("p.applicant", { a: ps.applicant }) : ""].filter(Boolean).join(" + ") || t("p.allTech");
let PSRC = null; // "api" | "sample" | "file"
function patSource() {
  if (PSRC === "sample" && SAMPLE_RECS.length) return "sample";
  if (cfg.worker) return "api";
  return SAMPLE_RECS.length ? "sample" : "demo";
}
function syncPatButtons() {
  const src = patSource();
  $("pSample").hidden = src === "sample" || !SAMPLE_RECS.length;
  $("pLive").hidden = src === "api" || !cfg.worker;
}
async function runPat() {
  if (MODE !== "pat") return;
  if ($("pcInput").value.trim()) patChips.add();
  const ps0 = pstate();
  if (ps0.bad.length) { setStatus("err", t("err.cls", { codes: ps0.bad.join(", ") })); return; }
  store.set("plast", JSON.stringify(ps0));
  const my = ++pinflight;
  $("pgo").disabled = true; $("pgrid").classList.add("loading");
  setStatus("", t("st.patQuerying"));
  const src = patSource(); syncPatButtons();
  if (src === "api") { setProgress(-1); patBusyAll(); }
  try {
    let d, kind, ps = ps0, offline = null;
    if (src === "sample") { d = analyzePatents(SAMPLE_RECS, ps); kind = "sample"; }
    else if (src === "demo") { d = patDemo(ps); kind = "demo"; }
    else {
      const latest = false;
      try {
        const psNow = ps;
        d = await fetchPat(ps, () => my === pinflight && MODE === "pat", (part, wait) => {
          PDATA = { ...part, ps: psNow, kind: "api", loading: !part.complete, offline: null };
          $("pgo").disabled = false; $("pgrid").classList.remove("loading");   // a new search stays possible while loading
          const views = availableViews(PDATA); if (!views.includes(PVIEW)) PVIEW = views[0] || "office";
          renderPat();
          setStatus("", t("pload.progress", { a: fmt(part.done), b: fmt(part.expected) }) + (wait ? t("pload.wait", { s: wait }) : "") + t("pload.cachedNote"));
          setProgress(part.expected ? part.done / part.expected : -1);
        });
        if (!d) return;
        kind = "api";
        if (d.complete !== false) pCacheSave(ps, d);
        else d.warnings = [t("pload.partial", { a: fmt(d.done), b: fmt(d.expected) }), ...(d.warnings || [])];
        if (latest) d.warnings = [t("pwarn.latest", { y: ps.y2 }) + (ps.y2 === CUR_YEAR ? t("pwarn.latestPart") : ""), ...(d.warnings || [])];
      } catch (err) {
        const hit = pCacheFind(ps);
        offline = { msg: err && err.message ? err.message : String(err), hit };
        if (hit) { d = hit.d; ps = { ...ps, ...hit.ps, bad: [] }; kind = "cached"; }
        else { d = { source: "epo", total: 0, byYear: [], byOffice: [], byApplicantCountry: null, topApplicants: [], topCodes: null, legal: null, top: null, warnings: [] }; kind = "offline"; }
      }
    }
    if (my !== pinflight || MODE !== "pat") return;
    PDATA = { ...d, ps, kind, demo: kind === "demo", offline };
    const views = availableViews(PDATA);
    if (!views.includes(PVIEW)) PVIEW = views[0] || "office";
    renderPat();
    $("updated").textContent = kind === "cached" ? new Date(offline.hit.t).toLocaleString(LOC(), { dateStyle: "short", timeStyle: "short" }) : now();
    const warn = d.warnings && d.warnings.length ? " · " + d.warnings[0] : "";
    if (kind === "demo") setStatus("demo", t("st.patDemo"));
    else if (kind === "api") setStatus("live", t("st.patLive", { src: d.source === "lens" ? "Lens.org" : t("src.epo") }) + warn);
    else if (kind === "cached") setStatus("err", t("st.patCached", { date: new Date(offline.hit.t).toLocaleString(LOC(), { dateStyle: "short", timeStyle: "short" }) }));
    else if (kind === "offline") setStatus("err", t("st.patOffline"));
    else setStatus("live", t("st.patSample", { n: fmt(d.total) }) + warn);
  } catch (e) { setStatus("err", e.message); }
  finally { if (my === pinflight) { $("pgo").disabled = false; $("pgrid").classList.remove("loading"); setProgress(null); if (!PDATA || !PDATA.loading) patBusyClear(); } }
}
const PAT_PANELS = ["pYearsPanel", "pMapPanel", "patNetPanel", "pCodesPanel", "pAppPanel", "officesPanel", "pTopPanel"];
function patBusyAll() { PAT_PANELS.forEach(id => busy(id, t("ld.loading"))); }
function patBusyClear() { PAT_PANELS.forEach(id => busy(id, null)); }
function patBusyFrom(d) {
  if (!d || d.kind !== "api" || !d.loading) { patBusyClear(); return; }
  busy("pYearsPanel", d.yearsDone ? null : t("ld.loading"));
  const offL = d.officesDone ? null : t("ld.offices", { a: fmt(d.officesN || 0), b: fmt(d.officesExpected || 0) });
  busy("pMapPanel", offL); busy("officesPanel", offL);
  const sL = d.sampleLoading ? t("ld.sample") : null;
  ["patNetPanel", "pCodesPanel", "pAppPanel", "pTopPanel"].forEach(id => busy(id, sL));
}
function renderPat() {
  sumClear("pat", PDATA);
  const d = PDATA; if (!d) return;
  const th = T(), ps = d.ps;
  patBusyFrom(d);
  const srcName = d.source === "lens" ? t("src.lens") : d.source === "epo" ? t("src.epo") : d.source === "sample" ? t("src.sample") : t("src.demo");
  ["pSrc1", "pSrc2", "pSrc3"].forEach(id => $(id).textContent = srcName);
  const banner = $("pDemoBanner");
  banner.classList.toggle("info", d.kind === "sample");
  banner.classList.toggle("err", d.kind === "cached" || d.kind === "offline");
  if (d.kind === "cached" || d.kind === "offline") {
    const h = d.offline.hit;
    banner.innerHTML = (h ? t("poff.cached", { what: esc(pWhat(h.ps)) + " · " + h.ps.y1 + (h.ps.y2 !== h.ps.y1 ? "–" + h.ps.y2 : ""), date: esc(new Date(h.t).toLocaleString(LOC(), { dateStyle: "long", timeStyle: "short" })) }) : t("poff.none"))
      + `<span class="note">${esc(t("poff.detail", { msg: d.offline.msg }))}</span> <button class="go" type="button" id="pRetry">${esc(t("poff.retry"))}</button>`;
    $("pRetry").addEventListener("click", () => runPat());
  }
  else if (d.kind === "demo") banner.innerHTML = t("pdemo.banner");
  else if (d.kind === "sample") { const m = SAMPLE.meta || {}; banner.innerHTML = t("pfile.sample", { n: fmt(SAMPLE_RECS.length), q: esc(m.query || ""), total: fmt(m.total) }); }
  banner.hidden = d.kind === "api";
  syncPatButtons();
  $("pSetup").hidden = !!cfg.worker;
  const what = pWhat(ps);
  $("pscope").innerHTML = t("pscope", { what: esc(what), where: esc(ps.countries.length ? t("p.juris", { c: ps.countries.map(officeName).join(" + ") }) : t("pp.world")), y1: ps.y1, y2: ps.y2 }).replace(/(\d{4})–\1/, "$1");
  $("pTot").textContent = fmt(d.total); $("pTotS").textContent = d.source === "demo" ? t("unit.demo") : (d.unit || t("pk.period"));
  const ym = new Map(d.byYear), last = CUR_YEAR - 2;
  const sumR = (a, b) => { let s = 0; for (let y = a; y <= b; y++) s += ym.get(y) || 0; return s; };
  const recent = sumR(last - 4, last), before = sumR(last - 9, last - 5);
  $("pGrowth").textContent = before > 0 && last - 9 >= ps.y1 ? (recent >= before ? "+" : "") + pct((recent - before) / before) : "—";
  $("pGrowthS").textContent = t("pk.growthS", { a: `${last - 4}–${last}`, b: `${last - 9}–${last - 5}` });
  if (d.byApplicantCountry) { $("pCtry").textContent = fmt(d.byApplicantCountry.length); $("pCtryS").textContent = d.sampleN ? t("pk.ctrySample", { n: fmt(d.sampleN) }) : t("pk.ctryS"); }
  else if (d.byOrigin) { $("pCtry").textContent = fmt(d.byOrigin.filter(r => ISO.includes(r[0])).length); $("pCtryS").textContent = t("pk.prioS"); }
  else { $("pCtry").textContent = "—"; $("pCtryS").textContent = d.sampleLoading ? t("pp.codesWait") : t("pk.ctryS"); }
  const offs = (d.byOffice || []).filter(r => r[1] > 0).sort((a, b) => b[1] - a[1]);
  $("pOff").textContent = fmt(offs.length); $("pOffS").textContent = offs.length ? t("pk.offFirst", { o: officeName(offs[0][0]) }) : t("pk.offS");
  const ap = d.topApplicants || [];
  $("pTopApp").textContent = ap.length ? ap[0][0] : "—";
  $("pTopAppS").textContent = ap.length ? t("pk.topS", { n: fmt(ap[0][1]) }) + (d.source === "epo" ? " · " + t("pk.inSample", { n: fmt(d.sampleN) }) : "") : (d.sampleLoading ? t("pp.codesWait") : "");
  const hasLegal = !!(d.legal && d.legal.length && d.legal.some(r => r[0]));
  if (hasLegal) {
    const tot = d.legal.reduce((a, r) => a + r[1], 0) || 1;
    const act = d.legal.filter(r => ["ACTIVE", "PENDING", "PATENTED"].includes(String(r[0]).toUpperCase())).reduce((a, r) => a + r[1], 0);
    $("pActiveK").textContent = t("pk.active"); $("pActive").textContent = pct(act / tot); $("pActiveS").textContent = t("pk.activeS");
  } else {
    const nApp = d.records ? new Set(d.records.flatMap(r => r.ap || [])).size : 0;
    $("pActiveK").textContent = t("pk.distinctApp"); $("pActive").textContent = d.records ? fmt(nApp) : "—";
    $("pActiveS").textContent = d.records && d.records.length ? t("pk.inSample", { n: fmt(d.sampleN || d.records.length) }) : (d.sampleLoading ? t("pp.codesWait") : t("ld.noSample"));
    if (d.records && !d.records.length) $("pActive").textContent = "—";
  }
  $("legalPanel").hidden = !hasLegal;
  $("officesPanel").classList.toggle("wide", !hasLegal);

  const c1 = chart("cPYears"), ax = axisCommon(th);
  if (c1) {
    const rg = d.range || [ps.y1, ps.y2];
    const ys = []; for (let y = rg[0]; y <= rg[1]; y++) ys.push(y);
    c1.setOption({
      animationDuration: 500, grid: { left: 8, right: 16, top: 16, bottom: 8, containLabel: true },
      tooltip: { trigger: "axis", ...tip(th), valueFormatter: v => fmt(v) },
      xAxis: { type: "category", data: ys, ...ax, splitLine: { show: false } },
      yAxis: { type: "value", ...ax, axisLine: { show: false }, axisLabel: { ...ax.axisLabel, formatter: v => fmt(v) } },
      series: [{ name: t("ser.patents"), type: "bar", barMaxWidth: 26, data: ys.map(y => ({ value: ym.get(y) || 0, itemStyle: { color: th.ochre, opacity: y >= CUR_YEAR - 1 ? 0.4 : 1, borderRadius: [2, 2, 0, 0] } })) }]
    }, true);
  }
  renderPMap(th);
  $("pCodesTitle").textContent = t("pp.codes", { s: ps.clsType === "ipc" ? t("opt.ipc") : "CPC" });
  document.querySelectorAll("#pLevelSeg button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.level === PLEVEL)));
  if (d.topCodes && d.topCodes.length) {
    const m = new Map();
    d.topCodes.forEach(([sym, n]) => { const k = rollup(sym, PLEVEL); m.set(k, (m.get(k) || 0) + n); });
    const rows = [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15);
    hbar("cPCodes", rows.map(([c, n]) => [c + (clsLabel(c) ? " · " + clsLabel(c) : ""), n]), th, th.ochre);
    const cc = charts.cPCodes;
    if (cc && !pCodesBound) { pCodesBound = true; cc.on("click", p => { const cd = String(p.name).split(" · ")[0]; if (cd) { $("pcls").value = cd; runPat(); } }); }
  } else { pCodesBound = false; noChart("cPCodes", d.sampleLoading ? t("pp.codesWait") : t("pp.codesNA")); }
  $("tPApplicants").tBodies[0].innerHTML = ap.length ? ap.slice(0, 20).map(([n, c], i) => `<tr><td class="rank">${i + 1}</td><td>${esc(n)}</td><td class="n">${fmt(c)}</td></tr>`).join("")
    : `<tr><td colspan="3" class="note">${esc(d.sampleLoading ? t("pp.codesWait") : t("pp.applicantsNA"))}</td></tr>`;
  hbar("cPOffice", offs.slice(0, 12).map(([c, n]) => [officeName(c), n]), th, th.ochre, t("pp.officesNA"));
  if (hasLegal) hbar("cPLegal", (d.legal || []).slice().sort((a, b) => b[1] - a[1]).map(([c, n]) => [I18N.fr["legal." + String(c).toUpperCase()] ? t("legal." + String(c).toUpperCase()) : c, n]), th, th.accent, t("pp.legalNA"));
  const mode = d.topBy || "recent";
  const TOPT = { cites: ["pp.top", "pp.topSrc", "th.cites"], rank: ["pp.topRank", "pp.topRankSrc", "th.offices"], recent: ["pp.topRecent", "pp.topRecentSrc", "th.offices"] }[mode] || ["pp.top", "pp.topSrc", "th.cites"];
  $("pTopTitle").textContent = t(TOPT[0]); $("pTopSrc").textContent = t(TOPT[1]); $("pTopCol").textContent = t(TOPT[2]);
  $("tPTop").tBodies[0].innerHTML = d.top && d.top.length ? d.top.slice(0, 25).map((p, i) => {
    const title = p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.title || t("pp.noTitle"))}</a>` : esc(p.title || t("pp.noTitle"));
    const last = mode === "cites" ? (p.cites == null ? "—" : fmt(p.cites)) : esc((p.offices || []).join(", "));
    return `<tr><td class="rank">${i + 1}</td><td class="w-title">${title}<div class="w-meta">${esc((p.applicants || []).join(", "))}</div></td><td class="mono" style="white-space:nowrap">${esc(p.number || "")}</td><td class="n">${esc((p.date || "").slice(0, 4))}</td><td class="n">${last}</td></tr>`;
  }).join("") : `<tr><td colspan="5" class="note">${esc(d.sampleLoading ? t("pp.codesWait") : t("pp.topNA"))}</td></tr>`;
  renderNet("pat");
}
function renderPMap(th) {
  const d = PDATA, sel = new Set(d.ps.countries);
  const views = availableViews(d);
  if (!views.includes(PVIEW)) PVIEW = views[0] || "office";
  document.querySelectorAll("#pMapSeg button").forEach(b => { b.hidden = !views.includes(b.dataset.pview); b.setAttribute("aria-pressed", String(b.dataset.pview === PVIEW)); });
  const src = { applicant: d.byApplicantCountry, origin: d.byOrigin, protection: d.byProtection, office: d.byOffice }[PVIEW] || [];
  const rows = (PVIEW === "office" ? src : mergeCounts(src)).filter(r => r[1] != null && r[1] > 0).sort((a, b) => b[1] - a[1]);
  const sampleView = d.source === "epo" && (PVIEW === "applicant" || PVIEW === "origin");
  const denom = (sampleView ? d.sampleN : d.total) || rows.reduce((a, r) => a + r[1], 0) || 1;
  const TT = { applicant: ["pp.mapApplicant", "th.country", "pp.noteApplicant"], origin: ["pp.mapOrigin", "th.country", "pp.noteOrigin"],
    protection: ["pp.mapProtection", "th.office", "pp.noteProtection"], office: ["pp.mapOffice", "th.office", "pp.noteOffice"] }[PVIEW];
  $("pMapTitle").textContent = t(TT[0]); $("pColName").textContent = t(TT[1]);
  $("pMapNote").textContent = (PVIEW === "applicant" && d.source === "epo" ? t("pp.noteApplicantSample", { n: fmt(d.sampleN) })
    : t(TT[2]) + (sampleView ? " (" + t("pk.inSample", { n: fmt(d.sampleN) }) + ")" : ""))
    + (PVIEW === "office" && d.source === "epo" && d.officesZero ? " " + t("pp.zeroOffices", { n: fmt(d.officesZero), m: fmt(d.officesN) }) + (d.ps.q ? " " + t("pp.zeroKw") : "") : "");
  const max = rows.length ? rows[0][1] : 1;
  LAST_PROWS = rows.map(r => [...r, denom]);
  $("tPCountries").tBodies[0].innerHTML = rows.length ? rows.slice(0, 80).map(([c, n], i) => `<tr data-code="${c}" class="${sel.has(c) ? "sel" : ""}"><td class="rank">${i + 1}</td><td>${esc(officeName(c))}<div class="bar"><i style="width:${(n / max * 100).toFixed(1)}%;background:var(--ochre)"></i></div></td><td class="n">${fmt(n)}</td><td class="n">${pct(n / denom)}</td></tr>`).join("")
    : `<tr><td colspan="4" class="note">${esc(t("pp.noData"))}</td></tr>`;
  const mn = mapName();
  if (!mn) { noChart("cPMap", t("map.noBase")); return; }
  const geoRows = rows.filter(([c]) => ISO.includes(c) || c === "EH");
  if (!geoRows.length) { noChart("cPMap", t("pp.noGeo")); return; }
  const c = chart("cPMap"); if (!c) return;
  const data = geoRows.map(([cc, n], i) => {
    const o = { name: geoName(cc), value: Math.log10(n + 1), raw: n, code: unify(cc), rank: i + 1 };
    if (sel.has(cc)) o.itemStyle = { borderColor: th.ink, borderWidth: 1.5 };
    if (unify(cc) === "MA") o.itemStyle = { ...(o.itemStyle || {}), borderWidth: sel.has(cc) ? 1.5 : 0 };
    return o;
  });
  if (!data.some(o => o.code === "MA")) data.push({ name: "Morocco", value: NaN, code: "MA", raw: null, itemStyle: { borderWidth: 0 } });
  const maxLog = Math.max(1, ...data.filter(o => !isNaN(o.value)).map(o => o.value));
  c.setOption({
    tooltip: { trigger: "item", ...tip(th), formatter: p => {
      const o = p.data; if (!o || !o.code) return esc(p.name);
      if (o.raw == null) return `<b>${esc(cname(o.code))}</b><br>${esc(t("tip.noPat"))}`;
      return `<b>${esc(cname(o.code))}</b> · ${ordinal(o.rank)}<br>${esc(t("tip.pats", { n: fmt(o.raw), p: pct(o.raw / denom) }))}`;
    } },
    visualMap: { min: 0, max: maxLog, left: 0, bottom: 0, orient: "horizontal", itemWidth: 10, itemHeight: 120, calculable: false,
      text: [fmt(Math.pow(10, maxLog)), "1"], textStyle: { color: th.muted, fontFamily: th.mono, fontSize: 11 },
      inRange: { color: [th.ochreSoft, th.ochre] }, outOfRange: { color: th.line } },
    series: [{ type: "map", map: mn, roam: true, scaleLimit: { min: 1, max: 8 }, top: 10, bottom: 30,
      itemStyle: { areaColor: th.line, borderColor: th.surface, borderWidth: 0.6 },
      emphasis: { label: { show: false }, itemStyle: { areaColor: th.accent } }, select: { disabled: true }, data }]
  }, true);
  if (!pMapBound) { pMapBound = true; c.on("click", p => { const cc = (p.data && p.data.code) || GEO2ISO[p.name]; if (cc) pFocusCountry(unify(cc)); }); }
}
function availableViews(d) {
  return ["applicant", "origin", "protection", "office"].filter(v => Array.isArray({ applicant: d.byApplicantCountry, origin: d.byOrigin, protection: d.byProtection, office: d.byOffice }[v]));
}
function pFocusCountry(cc) {
  if (PVIEW !== "office" && PVIEW !== "protection") return;
  if (PSEL.length === 1 && PSEL[0] === cc) return;
  PSEL = [cc]; patChips.draw(); runPat();
}
$("tPCountries").tBodies[0].addEventListener("click", e => {
  const tr = e.target.closest("tr[data-code]"); if (!tr) return;
  pFocusCountry(unify(tr.dataset.code));
});
document.querySelectorAll("#pMapSeg button").forEach(b => b.addEventListener("click", () => { if (b.disabled) return; PVIEW = b.dataset.pview; if (charts.cPMap) charts.cPMap.clear(); renderPMap(T()); }));
document.querySelectorAll("#pLevelSeg button").forEach(b => b.addEventListener("click", () => { PLEVEL = b.dataset.level; renderPat(); }));
$("pform").addEventListener("submit", e => { e.preventDefault(); runPat(); });
$("pclsType").addEventListener("change", () => runPat());

/* ======================================================================
   CO-OCCURRENCE NETWORKS (VOSviewer principles)
   ====================================================================== */
const NET = { pub: { color: "cluster", type: null, edges: [], nodes: [] }, pat: { color: "cluster", type: null, edges: [], nodes: [] } };
function louvain(n, edges) {
  const adj = Array.from({ length: n }, () => new Map());
  let m2 = 0;
  for (const e of edges) { adj[e.s].set(e.t, (adj[e.s].get(e.t) || 0) + e.w); adj[e.t].set(e.s, (adj[e.t].get(e.s) || 0) + e.w); m2 += 2 * e.w; }
  const k = adj.map(a => { let x = 0; a.forEach(v => { x += v; }); return x; });
  const comm = Array.from({ length: n }, (_, i) => i), tot = k.slice();
  if (!m2) return comm;
  for (let pass = 0; pass < 40; pass++) {
    let moved = false;
    for (let i = 0; i < n; i++) {
      const ci = comm[i], w = new Map();
      adj[i].forEach((v, j) => { if (j !== i) w.set(comm[j], (w.get(comm[j]) || 0) + v); });
      tot[ci] -= k[i];
      let best = ci, bestGain = (w.get(ci) || 0) - tot[ci] * k[i] / m2;
      w.forEach((wc, c) => { const g = wc - tot[c] * k[i] / m2; if (g > bestGain + 1e-12) { bestGain = g; best = c; } });
      comm[i] = best; tot[best] += k[i];
      if (best !== ci) moved = true;
    }
    if (!moved) break;
  }
  const size = new Map(); comm.forEach(c => size.set(c, (size.get(c) || 0) + 1));
  const rank = new Map([...size.entries()].sort((a, b) => b[1] - a[1]).map((x, i) => [x[0], i]));
  return comm.map(c => rank.get(c));
}
function buildNetwork(docs, field, maxNodes, maxNames) {
  const occ = new Map(), yrs = new Map(), lists = [];
  for (const d of docs) {
    let arr = d[field]; if (!arr || !arr.length) continue;
    if (maxNames && arr.length > maxNames) continue;
    arr = [...new Set(arr.map(x => String(x).trim()).filter(Boolean))];
    lists.push(arr);
    for (const x of arr) {
      occ.set(x, (occ.get(x) || 0) + 1);
      if (d.year) { const o = yrs.get(x) || [0, 0]; o[0] += d.year; o[1]++; yrs.set(x, o); }
    }
  }
  const top = [...occ.entries()].filter(e => e[1] >= 2).sort((a, b) => b[1] - a[1]).slice(0, maxNodes);
  const idx = new Map(top.map((e, i) => [e[0], i]));
  const ew = new Map();
  for (const arr of lists) {
    const sel = arr.filter(x => idx.has(x)).map(x => idx.get(x)).slice(0, 40);
    for (let a = 0; a < sel.length; a++) for (let b = a + 1; b < sel.length; b++) {
      const key = Math.min(sel[a], sel[b]) * 10000 + Math.max(sel[a], sel[b]);
      ew.set(key, (ew.get(key) || 0) + 1);
    }
  }
  let edges = [...ew.entries()].map(([key, w]) => ({ s: Math.floor(key / 10000), t: key % 10000, w })).sort((a, b) => b.w - a.w);
  /* each node keeps its strongest links (like link selection in VOSviewer) */
  const kept = [], perNode = new Array(top.length).fill(0), K = 6, CAP = Math.max(80, top.length * 8);
  for (const e of edges) { if (kept.length >= CAP) break; if (perNode[e.s] < K || perNode[e.t] < K) { kept.push(e); perNode[e.s]++; perNode[e.t]++; } }
  edges = kept;
  const deg = new Array(top.length).fill(0);
  edges.forEach(e => { deg[e.s]++; deg[e.t]++; });
  const remap = new Map(); top.forEach((_, i) => { if (deg[i] > 0) remap.set(i, remap.size); });
  const nodes = [];
  top.forEach(([name, o], i) => { if (!remap.has(i)) return; const y = yrs.get(name); nodes.push({ name, occ: o, year: y ? y[0] / y[1] : null, links: deg[i] }); });
  edges = edges.map(e => ({ s: remap.get(e.s), t: remap.get(e.t), w: e.w }));
  const comm = louvain(nodes.length, edges);
  nodes.forEach((n, i) => { n.cluster = comm[i]; });
  return { nodes, edges, clusters: nodes.length ? Math.max(...comm) + 1 : 0 };
}
function hexMix(a, b, x) {
  const p = h => { h = h.replace("#", ""); if (h.length === 3) h = h.split("").map(c => c + c).join(""); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
  try { const A = p(a), B = p(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * x).toString(16).padStart(2, "0")).join(""); } catch { return a; }
}
function yearColor(y, y0, y1, th) {
  if (y == null) return th.muted;
  const x = y1 > y0 ? (y - y0) / (y1 - y0) : 0.5;
  return x < 0.5 ? hexMix(th.accent2, th.accent, x * 2) : hexMix(th.accent, th.ochre, (x - 0.5) * 2);
}
function netTypes(p) {
  if (p === "pub") {
    if (!DATA || !DATA.docs) return null;
    const docs = DATA.docs.map(d => ({ year: d.year, kw: d.kw, countries: (d.countries || []).map(cname), authors: d.authors, inst: d.inst }));
    return [["kw", t("net.kw"), 0], ["countries", t("net.countries"), 0], ["authors", t("net.authors"), 25], ["inst", t("net.inst"), 0]]
      .filter(([f]) => docs.some(d => d[f] && d[f].length > 1)).map(([f, label, max]) => ({ key: f, label, field: f, max, docs }));
  }
  if (!PDATA) return null;
  if (!PDATA.records) return [];
  const sys = PDATA.ps.clsType === "ipc" ? t("opt.ipc") : "CPC";
  const docs = PDATA.records.map(r => ({ year: r.y, cpc: [...new Set((PDATA.ps.clsType === "ipc" ? r.ipc : r.cpc).map(c => rollup(c, PLEVEL)))],
    applicants: r.ap, inventors: r.in, prio: (r.pr || []).map(officeName), apc: (r.apc || []).map(c => cname(unify(c))) }));
  return [["cpc", t("net.cpc", { s: `${sys}, ${t("lvl." + PLEVEL).toLowerCase()}` }), 0], ["applicants", t("net.applicants"), 0], ["inventors", t("net.inventors"), 25], ["apc", t("net.apc"), 0], ["prio", t("net.prio"), 0]]
    .filter(([f]) => docs.some(d => d[f] && d[f].length > 1)).map(([f, label, max]) => ({ key: f, label, field: f, max, docs }));
}
function renderNet(p) {
  const st = NET[p], panel = $(p + "NetPanel"), chartId = p + "cNet";
  const types = netTypes(p);
  if (types === null) { panel.hidden = true; return; }
  panel.hidden = false;
  document.querySelectorAll(`#${p}NetColor button`).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.color === st.color)));
  const sel = $(p + "NetType");
  sel.innerHTML = types.map(x => `<option value="${x.key}">${esc(x.label)}</option>`).join("");
  sel.disabled = !types.length;
  $(p + "NetNote").textContent = (p === "pub" ? (DATA.mode === "file" ? t("net.noteFile") : t("net.noteLive")) : t("net.notePat")) + t("net.method");
  const clear = msg => { noChart(chartId, msg); $(p + "NetStats").textContent = ""; $(p + "NetLegend").innerHTML = ""; st.nodes = []; st.edges = []; };
  if (!types.length) { clear(p === "pat" && PDATA && !PDATA.records ? (PDATA.sampleLoading ? t("pp.codesWait") : t("net.na")) : t("net.empty")); return; }
  if (!types.some(x => x.key === st.type)) st.type = types[0].key;
  sel.value = st.type;
  const ty = types.find(x => x.key === st.type);
  const net = buildNetwork(ty.docs, ty.field, Number($(p + "NetSize").value) || 60, ty.max);
  if (!net.nodes.length) { clear(t("net.empty")); return; }
  st.nodes = net.nodes; st.edges = net.edges;
  const th = T(), pal = [1, 2, 3, 4, 5, 6, 7, 8].map(i => tok("--c" + i));
  const maxOcc = Math.max(...net.nodes.map(n => n.occ)), maxW = Math.max(...net.edges.map(e => e.w));
  const ys = net.nodes.map(n => n.year).filter(Boolean), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const colorOf = n => st.color === "year" ? yearColor(n.year, y0, y1, th) : pal[n.cluster % pal.length];
  const labelCut = net.nodes.map(n => n.occ).sort((a, b) => b - a)[Math.min(net.nodes.length - 1, Math.max(12, Math.round(net.nodes.length * 0.4)))];
  const c = chart(chartId); if (!c) return;
  c.setOption({
    animationDurationUpdate: 400,
    tooltip: { ...tip(th), formatter: q => {
      if (q.dataType === "edge") return `${esc(q.data.sn)} — ${esc(q.data.tn)}<br>${esc(t("net.tipEdge", { w: fmt(q.data.value) }))}`;
      const d = q.data;
      return `<b>${esc(d.name)}</b><br>${esc(t("net.tipNode", { n: fmt(d.occ), l: d.links, y: d.year ? fmtY(d.year) : "—" }))}` + (st.color === "cluster" ? `<br>${esc(t("net.cluster", { c: d.cluster + 1 }))}` : "");
    } },
    series: [{
      type: "graph", layout: "force", roam: true, draggable: true, cursor: "pointer",
      force: { repulsion: net.nodes.length > 100 ? 110 : 180, gravity: 0.09, edgeLength: [30, 120], friction: 0.2, layoutAnimation: true },
      labelLayout: { hideOverlap: true },
      emphasis: { focus: "adjacency", lineStyle: { opacity: 0.85 } },
      blur: { itemStyle: { opacity: 0.15 }, lineStyle: { opacity: 0.05 }, label: { opacity: 0.2 } },
      data: net.nodes.map(n => ({ name: n.name, value: n.occ, occ: n.occ, links: n.links, year: n.year, cluster: n.cluster,
        symbolSize: 8 + 32 * Math.sqrt(n.occ / maxOcc),
        itemStyle: { color: colorOf(n), borderColor: th.surface, borderWidth: 1 },
        label: { show: n.occ >= labelCut, position: "right", color: th.ink, fontFamily: th.body, fontSize: Math.round(10 + 4 * Math.sqrt(n.occ / maxOcc)) } })),
      links: net.edges.map(e => ({ source: net.nodes[e.s].name, target: net.nodes[e.t].name, value: e.w, sn: net.nodes[e.s].name, tn: net.nodes[e.t].name,
        lineStyle: { width: 0.4 + 3.2 * (e.w / maxW), color: st.color === "year" ? th.muted : colorOf(net.nodes[e.s]), opacity: 0.35, curveness: 0.15 } }))
    }]
  }, true);
  $(p + "NetStats").textContent = t("net.stats", { n: net.nodes.length, e: net.edges.length, c: net.clusters });
  if (st.color === "year") {
    const mid = (y0 + y1) / 2;
    $(p + "NetLegend").innerHTML = `<span class="note">${esc(t("net.yearLegend"))}</span><span class="mono">${fmtY(y0)}</span><span class="ramp" style="background:linear-gradient(90deg,${yearColor(y0, y0, y1, th)},${yearColor(mid, y0, y1, th)},${yearColor(y1, y0, y1, th)})"></span><span class="mono">${fmtY(y1)}</span>`;
  } else {
    const groups = [];
    for (let g = 0; g < Math.min(net.clusters, 8); g++) {
      const members = net.nodes.filter(n => n.cluster === g).sort((a, b) => b.occ - a.occ);
      if (members.length) groups.push(`<span><b style="background:${pal[g % pal.length]}"></b>${esc(t("net.cluster", { c: g + 1 }))} · ${esc(members.slice(0, 2).map(m => m.name).join(", "))}${members.length > 2 ? "…" : ""}</span>`);
    }
    $(p + "NetLegend").innerHTML = `<div class="legend">${groups.join("")}</div>`;
  }
}
["pub", "pat"].forEach(p => {
  $(p + "NetType").addEventListener("change", e => { NET[p].type = e.target.value; renderNet(p); });
  $(p + "NetSize").addEventListener("change", () => renderNet(p));
  document.querySelectorAll(`#${p}NetColor button`).forEach(b => b.addEventListener("click", () => { NET[p].color = b.dataset.color; renderNet(p); }));
  $(p + "NetCopy").addEventListener("click", async e => {
    const st = NET[p]; if (!st.nodes.length) return;
    const text = csv([["source", "target", "weight", "source_cluster", "target_cluster"], ...st.edges.map(x => [st.nodes[x.s].name, st.nodes[x.t].name, x.w, st.nodes[x.s].cluster + 1, st.nodes[x.t].cluster + 1])]);
    const b = e.currentTarget, old = b.textContent;
    try { await navigator.clipboard.writeText(text); b.textContent = t("net.copied"); } catch { b.textContent = t("m.copyFail"); }
    setTimeout(() => b.textContent = old, 1600);
  });
});

/* ======================================================================
   PATENT RECORDS: EMBEDDED ESPACENET SAMPLE
   ====================================================================== */
let SAMPLE = { meta: null, records: [] };
try { SAMPLE = JSON.parse($("patSample").textContent); } catch { SAMPLE = { meta: null, records: [] }; }
const SAMPLE_RECS = SAMPLE.records || [];
function filterPatents(recs, ps) {
  const words = ntitle(ps.q).split(" ").filter(w => w.length > 1);
  return recs.filter(r => {
    if (!r.y || r.y < ps.y1 || r.y > ps.y2) return false;
    if (words.length) { const txt = r._txt || (r._txt = ntitle(r.t + " " + r.a)); if (!words.every(w => txt.includes(w))) return false; }
    if (ps.codes.length) { const list = ps.clsType === "ipc" ? r.ipc : r.cpc; if (!list.some(x => ps.codes.some(c => normCode(x).startsWith(c)))) return false; }
    if (ps.countries.length && ![r.j, ...r.fj].some(c => ps.countries.includes(unify(c)))) return false;
    if (ps.applicant) { const a = ntitle(ps.applicant); if (!r.ap.some(x => ntitle(x).includes(a))) return false; }
    return true;
  });
}
const cntBy = (f, fn) => { const m = new Map(); for (const r of f) for (const x of new Set(fn(r) || [])) if (x) m.set(x, (m.get(x) || 0) + 1); return [...m.entries()].sort((a, b) => b[1] - a[1]); };
const patLink = r => r.id ? "https://lens.org/" + r.id : (r.k ? "https://worldwide.espacenet.com/patent/search?q=pn%3D" + encodeURIComponent(r.k) : null);
/* Indicators computed on records (Espacenet sample or EPO records) */
function sampleStats(f, ps) {
  const has = fn => f.some(r => { const v = fn(r); return Array.isArray(v) ? v.length : v; });
  let topBy, sorted;
  if (has(r => r.cb)) { topBy = "cites"; sorted = f.slice().sort((a, b) => b.cb - a.cb); }
  else if (has(r => r.rank) && !has(r => r.live)) { topBy = "rank"; sorted = f.slice().sort((a, b) => (a.rank || 1e9) - (b.rank || 1e9)); }
  else { topBy = "recent"; sorted = f.slice().sort((a, b) => String(b.d).localeCompare(String(a.d))); }
  return {
    byApplicantCountry: has(r => r.apc) ? cntBy(f, r => (r.apc || []).map(unify)) : null,
    byOrigin: has(r => r.pr) ? cntBy(f, r => r.pr) : null,
    topApplicants: cntBy(f, r => r.ap).slice(0, 20),
    topCodes: cntBy(f, r => ps.clsType === "ipc" ? r.ipc : r.cpc).slice(0, 400),
    legal: has(r => r.ls) ? cntBy(f, r => [r.ls]) : null,
    top: sorted.slice(0, 25).map(r => ({ title: r.t, number: r.k, date: r.d, applicants: (r.ap || []).slice(0, 2), cites: r.cb, offices: r.fj || [], url: patLink(r) })),
    topBy, records: f, sampleN: f.length
  };
}
function analyzePatents(recs, ps) {
  const f = filterPatents(recs, ps);
  const yrs = f.map(r => r.y).filter(Boolean);
  const range = yrs.length ? [Math.max(ps.y1, Math.min(...yrs)), Math.min(ps.y2, Math.max(...yrs))] : [ps.y1, ps.y2];
  const ym = new Map(); f.forEach(r => ym.set(r.y, (ym.get(r.y) || 0) + 1));
  const byYear = []; for (let y = range[0]; y <= range[1]; y++) byYear.push([y, ym.get(y) || 0]);
  return {
    source: "sample", unit: t("unit.sample"), total: f.length, range, byYear,
    byOffice: cntBy(f, r => [r.j]), byProtection: cntBy(f, r => r.fj && r.fj.length ? r.fj : [r.j]),
    ...sampleStats(f, ps),
    warnings: ps.countries.length ? [t("pwarn.jurisFile")] : []
  };
}
$("pSample").addEventListener("click", () => { PSRC = "sample"; runPat(); });
$("pLive").addEventListener("click", () => { PSRC = "api"; runPat(); });

/* ======================================================================
   WORLD BANK TAB (World Bank Open Data API: free, no key)
   ====================================================================== */
const WB_API = "https://api.worldbank.org/v2";
// [group, code, French label, English label]. Any other WDI code can be typed with "Other indicator".
const WB_IND = [
  ["rd", "GB.XPD.RSDV.GD.ZS", "Dépenses de R-D (% du PIB)", "R&D expenditure (% of GDP)"],
  ["rd", "SP.POP.SCIE.RD.P6", "Chercheurs en R-D (par million d'habitants)", "Researchers in R&D (per million people)"],
  ["rd", "IP.JRN.ARTC.SC", "Articles scientifiques et techniques", "Scientific and technical journal articles"],
  ["rd", "IP.PAT.RESD", "Demandes de brevets, résidents", "Patent applications, residents"],
  ["rd", "IP.PAT.NRES", "Demandes de brevets, non-résidents", "Patent applications, nonresidents"],
  ["rd", "IP.TMK.TOTL", "Demandes d'enregistrement de marques", "Trademark applications, total"],
  ["rd", "TX.VAL.TECH.MF.ZS", "Exportations de haute technologie (% des exportations manufacturées)", "High-technology exports (% of manufactured exports)"],
  ["rd", "TX.VAL.TECH.CD", "Exportations de haute technologie ($ US courants)", "High-technology exports (current US$)"],
  ["rd", "BX.GSR.ROYL.CD", "Redevances de propriété intellectuelle reçues ($ US courants)", "Charges for the use of intellectual property, receipts (current US$)"],
  ["eco", "NY.GDP.MKTP.CD", "PIB ($ US courants)", "GDP (current US$)"],
  ["eco", "NY.GDP.PCAP.CD", "PIB par habitant ($ US courants)", "GDP per capita (current US$)"],
  ["eco", "NY.GDP.MKTP.KD.ZG", "Croissance du PIB (% annuel)", "GDP growth (annual %)"],
  ["eco", "NE.EXP.GNFS.ZS", "Exportations de biens et services (% du PIB)", "Exports of goods and services (% of GDP)"],
  ["eco", "BX.KLT.DINV.WD.GD.ZS", "Investissements directs étrangers, entrées nettes (% du PIB)", "Foreign direct investment, net inflows (% of GDP)"],
  ["eco", "FP.CPI.TOTL.ZG", "Inflation, prix à la consommation (% annuel)", "Inflation, consumer prices (annual %)"],
  ["soc", "SP.POP.TOTL", "Population totale", "Population, total"],
  ["soc", "SE.TER.ENRR", "Taux de scolarisation dans le supérieur (% brut)", "School enrollment, tertiary (% gross)"],
  ["soc", "SE.XPD.TOTL.GD.ZS", "Dépenses publiques d'éducation (% du PIB)", "Government expenditure on education (% of GDP)"],
  ["soc", "IT.NET.USER.ZS", "Utilisateurs d'Internet (% de la population)", "Individuals using the Internet (% of population)"],
  ["soc", "SL.UEM.TOTL.ZS", "Chômage (% de la population active)", "Unemployment (% of total labor force)"],
  ["env", "EG.ELC.ACCS.ZS", "Accès à l'électricité (% de la population)", "Access to electricity (% of population)"],
  ["env", "EG.FEC.RNEW.ZS", "Énergies renouvelables (% de la consommation finale)", "Renewable energy consumption (% of total final energy)"],
  ["env", "SH.H2O.SMDW.ZS", "Eau potable gérée en toute sécurité (% de la population)", "People using safely managed drinking water services (% of population)"],
  ["env", "ER.H2O.FWST.ZS", "Niveau de stress hydrique (% des ressources disponibles)", "Level of water stress (% of available freshwater resources)"]
];
let WSEL = ["MA", "CA", "FR", "US"], WDATA = null, winflight = 0, wMapBound = false, wRankBound = false;
const wbChips = makeChips("wchips", "wcInput", () => WSEL, v => { WSEL = v; });
function fillWbIndicators() {
  const sel = $("wind"), cur = sel.value;
  sel.innerHTML = ["rd", "eco", "soc", "env"].map(g => `<optgroup label="${esc(t("wg." + g))}">` +
    WB_IND.filter(r => r[0] === g).map(r => `<option value="${r[1]}">${esc(LANG === "fr" ? r[2] : r[3])}</option>`).join("") + "</optgroup>").join("")
    + `<option value="_other">${esc(t("wf.other"))}</option>`;
  if (cur) sel.value = cur;
  $("wcode").hidden = sel.value !== "_other";
}
$("wind").addEventListener("change", () => {
  $("wcode").hidden = $("wind").value !== "_other";
  if ($("wind").value === "_other") $("wcode").focus(); else runWb();
});
const wbLabel = code => { const r = WB_IND.find(x => x[1] === code); return r ? (LANG === "fr" ? r[2] : r[3]) : ""; };
function wbState() {
  let y1 = parseInt($("wy1").value, 10) || 2000, y2 = parseInt($("wy2").value, 10) || CUR_YEAR;
  y2 = Math.min(Math.max(y2, 1960), CUR_YEAR); y1 = Math.min(Math.max(y1, 1960), y2);
  const code = ($("wind").value === "_other" ? $("wcode").value : $("wind").value).trim().toUpperCase();
  return { code, countries: WSEL.slice(), y1, y2 };
}
/* Direct call to the World Bank; if it fails (network, CORS), the same call goes through the proxy. */
const WCACHE = new Map();
async function wbFetch(path, params) {
  const qs = new URLSearchParams({ format: "json", ...params }).toString();
  const lp = (LANG === "fr" ? "/fr" : "/en") + path + "?" + qs;
  const hit = WCACHE.get(lp); if (hit && Date.now() - hit.t < 3600000) return hit.j;
  // through the site's proxy first (it caches answers and keeps the last good one), then directly
  const bases = cfg.worker ? [cfg.worker + "/worldbank", WB_API] : [WB_API];
  let err;
  for (const b of bases) {
    try {
      const r = await fetch(b + lp);
      if (!r.ok) {
        // keep the World Bank's own explanation when it gives one
        let why = ""; try { const t2 = await r.text(); const jj = JSON.parse(t2); why = (jj[0] && jj[0].message && jj[0].message[0] && jj[0].message[0].value) || jj.message || ""; } catch {}
        throw Object.assign(new Error("HTTP " + r.status + (why ? " · " + why : "")), { status: r.status });
      }
      const j = await r.json();
      if (Array.isArray(j) && j[0] && j[0].message) throw Object.assign(new Error((j[0].message[0] || {}).value || "API"), { bad: true });
      const st = r.headers.get("X-Fetched-At");
      if (r.headers.get("X-Stale") && st) { try { Object.defineProperty(j, "__staleAt", { value: Date.parse(st) }); } catch {} }
      WCACHE.set(lp, { t: Date.now(), j }); return j;
    } catch (e) { err = e; if (e.bad) break; }
  }
  throw err;
}
/* Time series, with fallbacks when the World Bank refuses the request (HTTP 400 or "invalid value"):
   1) all countries at once; 2) period ending last year; 3) one country at a time (unknown countries are skipped). */
async function wbSeries(code, countries, y1, y2) {
  const path = c => "/country/" + c + "/indicator/" + encodeURIComponent(code);
  const all = [...countries, "WLD"].join(";");
  const one = j => ({ rows: j[1] || [], skipped: [], staleAt: j.__staleAt || null });
  try { return one(await wbFetch(path(all), { date: y1 + ":" + y2, per_page: "20000" })); }
  catch (e) { if (!(e.status === 400 || e.bad)) throw e; }
  const yEnd = Math.max(y1, Math.min(y2, CUR_YEAR - 1));
  try { return one(await wbFetch(path(all), { date: y1 + ":" + yEnd, per_page: "20000" })); }
  catch (e) { if (!(e.status === 400 || e.bad)) throw e; }
  const rows = [], skipped = []; let last;
  for (const c of [...countries, "WLD"]) {
    try { rows.push(...((await wbFetch(path(c), { date: y1 + ":" + yEnd, per_page: "2000" }))[1] || [])); }
    catch (e) { last = e; if (c !== "WLD") skipped.push(c); }
  }
  if (!rows.length && last) throw last;
  return { rows, skipped };
}
const COLON = () => LANG === "fr" ? " : " : ": ";
/* line colors: the third site color (World Bank) first, then the others */
const WB_PAL = th => [th.wb, th.accent, th.ochre, th.accent2, "#9b5de5", "#e07a5f", "#3d8b8b", "#b08968"];
const fmtV = v => {
  if (v == null || isNaN(v)) return "—";
  const a = Math.abs(v);
  if (a >= 1e6) return new Intl.NumberFormat(LOC(), { notation: "compact", maximumFractionDigits: 2 }).format(v);
  return Number(v).toLocaleString(LOC(), { maximumFractionDigits: a < 10 ? 2 : a < 1000 ? 1 : 0 });
};
const wbKey = s => [s.code, s.countries.join(","), s.y1, s.y2, LANG].join("|");
const wbOut = d => ({ ...d, byC: mapsOut(d.byC) });
const wbIn = d => ({ ...d, byC: mapsIn(d.byC) });
async function runWb() {
  if (MODE !== "wb") return;
  if ($("wcInput").value.trim()) wbChips.add();
  const s = wbState();
  if (!s.code) { setStatus("err", t("wst.needCode")); return; }
  store.set("wlast", JSON.stringify(s));
  const my = ++winflight;
  setStatus("", t("wst.loading")); setProgress(-1);
  document.querySelectorAll("#wbView .panel").forEach(p => busy(p, t("ld.loading")));
  try {
    // the definition and the world ranking are optional: if they fail, the trend is still shown
    const [meta, series, latest] = await Promise.all([
      wbFetch("/indicator/" + encodeURIComponent(s.code), {}).catch(e => { if (e.bad) throw e; return null; }),
      wbSeries(s.code, s.countries, s.y1, s.y2),
      wbFetch("/country/all/indicator/" + encodeURIComponent(s.code), { mrnev: "1", per_page: "500" }).catch(() => null)
    ]);
    if (my !== winflight || MODE !== "wb") return;
    const im = (meta && meta[1] && meta[1][0]) || {};
    const rows = series.rows, lrows = (latest && latest[1]) || [];
    const isW = r => r.countryiso3code === "WLD" || (r.country && r.country.id === "1W");
    const iso = new Set(ISO);
    const byC = new Map();
    rows.forEach(r => {
      if (r.value == null) return;
      const k = isW(r) ? "WLD" : r.country && r.country.id; if (!k) return;
      if (!byC.has(k)) byC.set(k, new Map());
      byC.get(k).set(Number(r.date), Number(r.value));
    });
    const world = lrows.find(isW);
    const ranking = lrows.filter(r => r.value != null && r.country && iso.has(r.country.id))
      .map(r => [r.country.id, Number(r.value), Number(r.date)]).sort((a, b) => b[1] - a[1]);
    WDATA = { s, name: im.name || wbLabel(s.code) || s.code, note: im.sourceNote || "", org: im.sourceOrganization || "",
      source: im.source && im.source.value || "", updated: (latest && latest[0] && latest[0].lastupdated) || "", skipped: series.skipped,
      byC, ranking, world: world && world.value != null ? [Number(world.value), Number(world.date)] : null, stale: null };
    // world ranking unavailable: use the last one saved for this indicator
    const rkey = s.code + "|" + LANG;
    if (latest && ranking.length && !latest.__staleAt) LG.set("wbr", rkey, { ranking, world: WDATA.world, updated: WDATA.updated }, 20);
    else if (!ranking.length) { const hr = LG.get("wbr", rkey); if (hr) { Object.assign(WDATA, { ranking: hr.d.ranking, world: hr.d.world, updated: hr.d.updated }); WDATA.stale = { t: hr.t, part: true }; } }
    if (series.staleAt) WDATA.stale = { t: series.staleAt };
    else if (byC.size) LG.set("wb", wbKey(s), wbOut(WDATA), 12);
    renderWb();
    if (WDATA.stale && !WDATA.stale.part) setStatus("err", t("stale.status", { src: t("src.wb"), date: fmtWhen(WDATA.stale.t) }));
    else setStatus(series.skipped.length ? "demo" : "live", t("wst.ok") + (series.skipped.length ? " · " + t("wst.skipped", { c: series.skipped.map(cname).join(", ") }) : ""));
    $("updated").textContent = now();
  } catch (e) {
    if (my !== winflight) return;
    // the World Bank does not answer: show the last data saved for this indicator, with its date
    const hit = !e.bad && LG.get("wb", wbKey(s), k => k.startsWith(s.code + "|"));
    if (hit) {
      WDATA = wbIn(hit.d); WDATA.stale = { t: hit.t, msg: e.message };
      renderWb();
      setStatus("err", t("stale.status", { src: t("src.wb"), date: fmtWhen(hit.t) }));
    } else setStatus("err", e.bad ? t("wst.badCode", { code: s.code }) : t("wst.err", { msg: e.message }));
  } finally {
    if (my === winflight) { setProgress(null); document.querySelectorAll("#wbView .panel").forEach(p => busy(p, null)); }
  }
}
function renderWb() {
  const d = WDATA; if (!d) return;
  sumClear("wb", WDATA);
  const th = T(), s = d.s, ax = axisCommon(th);
  const cn = c => c === "WLD" ? t("w.world") : cname(c);
  const sb = $("wStale");
  if (d.stale) {
    sb.innerHTML = esc(t(d.stale.part ? "stale.part" : "stale.banner", { src: t("src.wb"), date: fmtWhen(d.stale.t) })) + ` <button class="go" type="button" id="wRetry">${esc(t("poff.retry"))}</button>`;
    sb.hidden = false; $("wRetry").addEventListener("click", () => runWb());
  } else sb.hidden = true;
  $("wscope").innerHTML = `<b>${esc(d.name)}</b> · ${esc(s.countries.length ? s.countries.map(cname).join(", ") : t("wscope.none"))} · ${s.y1}–${s.y2}`;
  // KPIs: first selected country
  const c0 = s.countries[0], m0 = c0 && d.byC.get(c0);
  const yrs0 = m0 ? [...m0.keys()].sort((a, b) => a - b) : [];
  if (c0 && yrs0.length) {
    const yl = yrs0[yrs0.length - 1], yf = yrs0[0];
    $("wK1").textContent = fmtV(m0.get(yl)); $("wK1s").textContent = cname(c0) + " · " + yl;
    const a = m0.get(yf), b = m0.get(yl);
    if (yrs0.length > 1 && a > 0 && b >= 0) { const ch = b / a - 1; $("wK3").textContent = (ch > 0 ? "+" : "") + pct(ch); }
    else $("wK3").textContent = yrs0.length > 1 ? fmtV(b - a) : "—";
    $("wK3s").textContent = cname(c0) + " · " + yf + " → " + yl;
  } else { $("wK1").textContent = "—"; $("wK1s").textContent = c0 ? cname(c0) + " · " + t("wst.noData") : t("wk.noCountry"); $("wK3").textContent = "—"; $("wK3s").textContent = ""; }
  const ri = c0 ? d.ranking.findIndex(r => r[0] === c0) : -1;
  $("wK2").innerHTML = ri >= 0 ? ordinal(ri + 1) : "—";
  $("wK2s").textContent = ri >= 0 ? t("wk.rankS", { c: cname(c0), n: fmt(d.ranking.length) }) : (c0 ? cname(c0) : t("wk.noCountry"));
  $("wK4").textContent = d.world ? fmtV(d.world[0]) : "—"; $("wK4s").textContent = d.world ? t("w.world") + " · " + d.world[1] : "";
  // Trend
  const ys = []; for (let y = s.y1; y <= s.y2; y++) ys.push(y);
  const keys = [...s.countries.filter(c => d.byC.has(c)), ...(d.byC.has("WLD") && $("wWorld").checked ? ["WLD"] : [])];
  if (!keys.length) noChart("cWTrend", t("na.wtrend"));
  else {
    const pal = WB_PAL(th);
    let first = ys.findIndex(y => keys.some(k => d.byC.get(k).has(y))); if (first < 0) first = 0;
    let last = ys.length - 1; while (last > first && !keys.some(k => d.byC.get(k).has(ys[last]))) last--;
    const yv = ys.slice(first, last + 1);
    const c = chart("cWTrend");
    if (c) c.setOption({
      animationDuration: 500, color: pal, grid: { left: 8, right: 16, top: 36, bottom: 8, containLabel: true },
      legend: { top: 0, left: 0, textStyle: { color: th.ink, fontSize: 12 }, icon: "roundRect", itemWidth: 12, itemHeight: 4 },
      tooltip: { trigger: "axis", ...tip(th), valueFormatter: v => fmtV(v) },
      xAxis: { type: "category", data: yv, boundaryGap: false, ...ax, splitLine: { show: false } },
      yAxis: { type: "value", scale: true, ...ax, axisLine: { show: false }, axisLabel: { ...ax.axisLabel, formatter: v => fmtV(v) } },
      series: keys.map((k, i) => ({ name: cn(k), type: "line", connectNulls: true, symbolSize: 5, showSymbol: yv.length < 30,
        data: yv.map(y => d.byC.get(k).has(y) ? d.byC.get(k).get(y) : null),
        ...(k === "WLD" ? { lineStyle: { type: "dashed", width: 1.5, color: th.muted }, itemStyle: { color: th.muted } } : { lineStyle: { width: 2.2 }, itemStyle: { color: pal[i % pal.length] } }) }))
    }, true);
  }
  $("wUnitNote").textContent = d.name + (d.updated ? " · " + t("w.updated") + COLON() + d.updated : "");
  // Map + ranking
  const sel = new Set(s.countries), rk = d.ranking, max = rk.length ? Math.max(...rk.map(r => Math.abs(r[1]))) : 1;
  $("tWRank").tBodies[0].innerHTML = rk.length ? rk.map(([c, v, y], i) => `<tr data-code="${c}" class="${sel.has(c) ? "sel" : ""}"><td class="rank">${i + 1}</td><td>${esc(cname(c))}<div class="bar"><i style="width:${(Math.abs(v) / (max || 1) * 100).toFixed(1)}%;background:var(--wb)"></i></div></td><td class="n">${fmtV(v)}</td><td class="n">${y}</td></tr>`).join("")
    : `<tr><td colspan="4" class="note">${esc(t("na.wmap"))}</td></tr>`;
  if (!wRankBound) { wRankBound = true; $("tWRank").tBodies[0].addEventListener("click", e => { const tr = e.target.closest("tr[data-code]"); if (tr) wToggle(tr.dataset.code); }); }
  const mn = mapName();
  if (!mn) noChart("cWMap", t("map.noBase"));
  else if (!rk.length) noChart("cWMap", t("na.wmap"));
  else {
    const pos = rk.every(r => r[1] > 0), vals = rk.map(r => r[1]);
    const useLog = pos && Math.max(...vals) / Math.min(...vals) > 200;
    const tr = v => useLog ? Math.log10(v) : v;
    const data = rk.map(([cc, v, y], i) => {
      const o = { name: geoName(cc), value: tr(v), raw: v, year: y, code: cc, rank: i + 1 };
      if (sel.has(cc)) o.itemStyle = { borderColor: th.ink, borderWidth: 1.5 };
      if (cc === "MA" && !sel.has(cc)) o.itemStyle = { borderWidth: 0 };
      return o;
    });
    if (!data.some(o => o.code === "MA")) data.push({ name: "Morocco", value: NaN, code: "MA", raw: null, itemStyle: { borderWidth: 0 } });
    const tv = data.filter(o => !isNaN(o.value)).map(o => o.value);
    const c = chart("cWMap");
    if (c) {
      c.setOption({
        tooltip: { trigger: "item", ...tip(th), formatter: p => {
          const o = p.data; if (!o || !o.code) return esc(p.name);
          if (o.raw == null) return `<b>${esc(cname(o.code))}</b><br>${esc(t("wst.noData"))}`;
          return `<b>${esc(cname(o.code))}</b> · ${ordinal(o.rank)}<br>${fmtV(o.raw)} <span style="color:${th.muted}">(${o.year})</span>`;
        } },
        visualMap: { min: Math.min(...tv), max: Math.max(...tv), left: 0, bottom: 0, orient: "horizontal", itemWidth: 10, itemHeight: 120, calculable: false,
          text: [fmtV(useLog ? Math.pow(10, Math.max(...tv)) : Math.max(...tv)), fmtV(useLog ? Math.pow(10, Math.min(...tv)) : Math.min(...tv))],
          textStyle: { color: th.muted, fontFamily: th.mono, fontSize: 11 }, inRange: { color: [th.wbSoft, th.wb] }, outOfRange: { color: th.line } },
        series: [{ type: "map", map: mn, roam: true, scaleLimit: { min: 1, max: 8 }, top: 10, bottom: 30,
          itemStyle: { areaColor: th.line, borderColor: th.surface, borderWidth: 0.6 },
          emphasis: { label: { show: false }, itemStyle: { areaColor: th.ochre } }, select: { disabled: true }, data }]
      }, true);
      if (!wMapBound) { wMapBound = true; c.on("click", p => { const cc = (p.data && p.data.code) || GEO2ISO[p.name]; if (cc) wToggle(unify(cc)); }); }
    }
  }
  // Definition
  const lines = [];
  lines.push(`<p><b>${esc(d.name)}</b> <span class="mono">· ${esc(t("w.code"))} ${esc(s.code)}</span></p>`);
  if (d.note) lines.push(`<p>${esc(d.note)}</p>`);
  if (d.org || d.source) lines.push(`<p class="note">${esc(t("w.source") + COLON())}${esc([d.org, d.source].filter(Boolean).join(" · "))}</p>`);
  lines.push(`<p class="note"><a href="https://data.worldbank.org/indicator/${encodeURIComponent(s.code)}" target="_blank" rel="noopener">data.worldbank.org/indicator/${esc(s.code)}</a></p>`);
  $("wAbout").innerHTML = lines.join("");
}
function wToggle(cc) {
  if (!cc) return;
  WSEL = WSEL.includes(cc) ? WSEL.filter(x => x !== cc) : [...WSEL, cc];
  wbChips.draw(); runWb();
}
async function saveCSV(filename, text) {
  const data = "﻿" + text;
  try {
    const blob = new Blob([data], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  } catch {}
}
$("wDlSeries").addEventListener("click", () => {
  if (!WDATA) return; const d = WDATA, out = [["indicator", "code", "country_code", "country", "year", "value"]];
  d.byC.forEach((m, c) => [...m.entries()].sort((a, b) => a[0] - b[0]).forEach(([y, v]) => out.push([d.name, d.s.code, c, c === "WLD" ? t("w.world") : cname(c), y, v])));
  saveCSV("worldbank_" + d.s.code + "_" + d.s.y1 + "-" + d.s.y2 + ".csv", csv(out));
});
$("wDlRank").addEventListener("click", () => {
  if (!WDATA) return; const d = WDATA;
  saveCSV("worldbank_" + d.s.code + "_latest.csv", csv([["rank", "country_code", "country", "value", "year", "indicator"], ...d.ranking.map(([c, v, y], i) => [i + 1, c, cname(c), v, y, d.name])]));
});
$("wform").addEventListener("submit", e => { e.preventDefault(); runWb(); });
try { $("wWorld").checked = store.get("wworld", "1") !== "0"; } catch {}
$("wWorld").addEventListener("change", () => { store.set("wworld", $("wWorld").checked ? "1" : "0"); if (WDATA) renderWb(); });
$("tabWb").addEventListener("click", () => setMode("wb"));

/* ---------- tabs ---------- */
function setMode(m) {
  MODE = m;
  $("tabLive").setAttribute("aria-selected", String(m === "live"));
  $("tabPat").setAttribute("aria-selected", String(m === "pat"));
  $("tabFile").setAttribute("aria-selected", String(m === "file"));
  $("tabAbout").setAttribute("aria-selected", String(m === "about"));
  $("tabWb").setAttribute("aria-selected", String(m === "wb"));
  document.body.classList.toggle("mode-file", m === "file");
  // "Sources & API keys" is only offered in the Import and merge tab
  $("btnSettings").hidden = m !== "file";
  if (m !== "file") { $("settings").hidden = true; $("btnSettings").setAttribute("aria-expanded", "false"); }
  $("liveControls").hidden = m !== "live"; $("patControls").hidden = m !== "pat"; $("importer").hidden = m !== "file"; $("wbControls").hidden = m !== "wb";
  $("autoBox").hidden = m === "file" || m === "wb"; $("statusBar").hidden = m === "about";
  const isCustom = m.startsWith("custom:"), cid = isCustom ? m.slice(7) : "";
  document.querySelectorAll("#tabs [data-custom]").forEach(b => b.setAttribute("aria-selected", String(b.dataset.custom === cid)));
  if (isCustom) { $("liveControls").hidden = true; $("autoBox").hidden = true; $("statusBar").hidden = true; }
  $("pubView").hidden = m === "pat" || m === "about" || m === "wb" || isCustom; $("patView").hidden = m !== "pat"; $("wbView").hidden = m !== "wb"; $("aboutView").hidden = m !== "about"; $("customView").hidden = !isCustom;
  try {
    const want = ({ about: "#about", wb: "#worldbank", pat: "#patents", file: "#import" })[m] || (isCustom ? "#" + cid : "");
    if (want && location.hash !== want) location.hash = want.slice(1);
    else if (!want && location.hash && location.hash !== "#") history.replaceState(null, "", location.pathname + location.search);
  } catch {}
  if (isCustom) { inflight++; pinflight++; $("demoBanner").hidden = true; $("fileBanner").hidden = true; setProgress(null); renderCustom(cid); window.scrollTo(0, 0); return; }
  if (m === "about") { inflight++; pinflight++; $("demoBanner").hidden = true; $("fileBanner").hidden = true; renderAbout(); window.scrollTo(0, 0); return; }
  if (m !== "live") $("demoBanner").hidden = true;
  if (m !== "file") $("fileBanner").hidden = true;
  Object.values(charts).forEach(c => c.resize());
  if (m === "live") run();
  else if (m === "pat") { inflight++; $("go").disabled = false; $("grid").classList.remove("loading"); runPat(); }
  else if (m === "wb") { inflight++; pinflight++; $("go").disabled = false; $("pgo").disabled = false; $("grid").classList.remove("loading"); runWb(); }
  else {
    inflight++; pinflight++; $("go").disabled = false; $("pgo").disabled = false; $("grid").classList.remove("loading");
    if (FILES.length) { DATA = dataFromMerge(MERGE || runMerge()); PAT = null; renderFileBanner(); renderAll(); setStatus("live", t("st.fileLoaded")); }
    else { $("mergePanel").hidden = true; setStatus("", t("st.chooseFile")); }
  }
}
$("tabLive").addEventListener("click", () => setMode("live"));
// The site logo and name always bring the visitor back to the live search, at the top of the page.
{ const home = e => {
    if (!e.target.closest("#siteLogo, .brand .logo")) return;
    if (e.type === "keydown" && e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault(); window.scrollTo(0, 0);
    if (MODE !== "live") setMode("live");
  };
  const brand = document.querySelector(".brand");
  if (brand) { brand.addEventListener("click", home); brand.addEventListener("keydown", home); }
  const box = document.querySelector(".brand .logo");
  if (box) { box.setAttribute("role", "link"); box.tabIndex = 0; }
}
$("tabPat").addEventListener("click", () => setMode("pat"));
$("tabFile").addEventListener("click", () => setMode("file"));
$("tabAbout").addEventListener("click", () => setMode("about"));
window.addEventListener("hashchange", () => {
  const h = location.hash.slice(1);
  if (h === "about" && MODE !== "about") setMode("about");
  else if (h === "worldbank" && MODE !== "wb") setMode("wb");
  else if (h === "patents" && MODE !== "pat") setMode("pat");
  else if (h === "import" && MODE !== "file") setMode("file");
  else if (!h && MODE !== "live" && !MODE.startsWith("custom:")) setMode("live");
  else if (h && CUSTOM.some(x => x.id === h) && MODE !== "custom:" + h) setMode("custom:" + h);
});
/* The About page is read from pages/about-fr.md and pages/about.md when they exist in the repository
   (site.json "aboutFile" can point elsewhere, or "" to keep the built-in text); otherwise the built-in text is shown. */
const ABOUT_DEFAULT = { fr: "pages/about-fr.md", en: "pages/about.md" };
let aboutSeq = 0;
async function renderAbout() {
  const my = ++aboutSeq, body = $("aboutBody");
  const files = SITE && SITE.aboutFile !== undefined ? SITE.aboutFile : ABOUT_DEFAULT;
  const file = pickLang(files);
  let fromFile = false;
  if (file && /^https?:$/.test(location.protocol)) {
    try { const r = await fetch(file, { cache: "no-cache" }); fromFile = r.ok; } catch {}
  }
  if (my !== aboutSeq || MODE !== "about") return;
  $("aboutTitle").hidden = $("aboutLead").hidden = fromFile;
  body.classList.toggle("custom", fromFile);
  if (fromFile) await renderFileInto(body, file, () => MODE === "about" && my === aboutSeq);
  else body.innerHTML = t("about.body");
  if (my !== aboutSeq) return;
  // table of contents: the sections of the built-in text, or the ## headings of the file
  const heads = fromFile ? [...body.querySelectorAll("h2")] : [...body.querySelectorAll("section")].map(sec => sec.querySelector("h3")).filter(Boolean);
  heads.forEach((h, i) => { const target = fromFile ? h : h.parentElement; if (!target.id) target.id = "ab-sec-" + i; });
  $("aboutToc").innerHTML = heads.length ? `<span class="flabel">${esc(t("about.toc"))}</span>` + heads.map(h => {
    const id = (fromFile ? h : h.parentElement).id;
    return `<button type="button" class="ghost" data-sec="${esc(id)}">${esc(h.textContent)}</button>`;
  }).join("") : "";
  $("aboutToc").querySelectorAll("[data-sec]").forEach(b => b.addEventListener("click", () => { const el = $(b.dataset.sec); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }));
  const a = SITE_CONFIG.about || {}, parts = [];
  if (a.name) parts.push(`<span>${esc(t("about.author"))} : <b>${esc(a.name)}</b></span>`);
  if (a.contact) parts.push(`<span>${esc(t("about.contact"))} : <span class="mono">${esc(a.contact)}</span></span>`);
  $("aboutByline").innerHTML = parts.join(""); $("aboutByline").hidden = !parts.length;
  const extra = SITE && SITE.aboutExtra ? pickLang(SITE.aboutExtra) : "";
  $("aboutExtra").hidden = !extra;
  if (extra) renderFileInto($("aboutExtra"), extra, () => MODE === "about");
}

/* ======================================================================
   NO-CODE CUSTOMIZATION: site.json + pages/ folder
   ====================================================================== */
let SITE = null;
const CUSTOM = [];   // added tabs: { id, title: {fr, en}, file }
const MARKED_URL = "https://cdnjs.cloudflare.com/ajax/libs/marked/4.3.0/marked.min.js";
const pickLang = v => v == null ? "" : typeof v === "string" ? v : (v[LANG] || v.fr || v.en || "");
const BUILTIN_TABS = { live: "tabLive", patents: "tabPat", worldbank: "tabWb", import: "tabFile", about: "tabAbout" };
async function renderFileInto(el, file, stillWanted) {
  el.innerHTML = `<p class="note">${esc(t("ld.loading"))}</p>`;
  try {
    const r = await fetch(file, { cache: "no-store" });
    if (!r.ok) throw new Error("HTTP " + r.status);
    let html = await r.text();
    if (/\.(md|markdown|txt)$/i.test(file)) {
      if (!window.marked) await loadScript(MARKED_URL);
      html = window.marked.parse(html);
    }
    if (stillWanted && !stillWanted()) return;
    el.innerHTML = html;
    // embed codes containing a <script> (Twitter, Flourish…) must be re-activated
    el.querySelectorAll("script").forEach(old => {
      const sc = document.createElement("script");
      [...old.attributes].forEach(a => sc.setAttribute(a.name, a.value));
      sc.textContent = old.textContent; old.replaceWith(sc);
    });
    el.querySelectorAll("a[href^='http']").forEach(a => { a.target = "_blank"; a.rel = "noopener"; });
    renderWbBlocks(el, stillWanted);
  } catch (e) {
    el.innerHTML = `<div class="banner err">${esc(t("custom.err", { file, msg: e.message }))}</div>`;
  }
}
/* Pages embedded with <iframe class="auto-height" src="..."> (for example the SDG 17 project) send their
   height with postMessage({type: "ix-height", h}); the frame then grows with its content, without an inner scrollbar. */
window.addEventListener("message", e => {
  const d = e.data;
  if (!d || d.type !== "ix-height" || !(d.h > 0)) return;
  document.querySelectorAll("iframe.auto-height").forEach(f => {
    if (f.contentWindow === e.source) f.style.height = Math.min(Math.ceil(d.h) + 4, 30000) + "px";
  });
});
/* World Bank charts inside custom pages, drawn by the site (no iframe, so no "429 too many requests"):
   <div class="wb-chart" data-indicator="GB.XPD.RSDV.GD.ZS" data-countries="MA,CA,FR,US" data-from="2000" data-per="million"></div>
   data-countries, data-from and data-per are optional; data-per="million" divides by population (per million people). */
let WBC = [];
const mapsOut = byC => [...byC].map(([k, m]) => [k, [...m]]);
const mapsIn = arr => new Map((arr || []).map(([k, m]) => [k, new Map(m)]));
async function renderWbBlocks(root, stillWanted) {
  WBC.forEach(c => { try { c.dispose(); } catch {} }); WBC = [];
  const blocks = [...root.querySelectorAll(".wb-chart[data-indicator]")];
  for (const el of blocks) {
    if (stillWanted && !stillWanted()) return;
    const code = el.dataset.indicator.trim().toUpperCase();
    const ctry = (el.dataset.countries || "MA,CA,FR,US").split(/[,;\s]+/).map(x => x.trim().toUpperCase()).filter(x => /^[A-Z]{2}$/.test(x));
    const from = Math.max(1960, parseInt(el.dataset.from, 10) || 2000), per = el.dataset.per === "million";
    const bkey = [code, ctry.join(","), from, per ? "pm" : "", LANG].join("|");
    el.innerHTML = `<div class="wbc-chart"><p class="note">${esc(t("ld.loading"))}</p></div><p class="note wbc-src"></p>`;
    let data, stale = null;
    try {
      const q = [...ctry, "WLD"].join(";"), params = { date: from + ":" + CUR_YEAR, per_page: "20000" };
      const [ser, pop] = await Promise.all([
        wbFetch("/country/" + q + "/indicator/" + encodeURIComponent(code), params)
          .catch(e => { if (e.status === 400) return wbFetch("/country/" + q + "/indicator/" + encodeURIComponent(code), { ...params, date: from + ":" + (CUR_YEAR - 1) }); throw e; }),
        per ? wbFetch("/country/" + q + "/indicator/SP.POP.TOTL", params).catch(() => wbFetch("/country/" + q + "/indicator/SP.POP.TOTL", { ...params, date: from + ":" + (CUR_YEAR - 1) })) : Promise.resolve(null)
      ]);
      if (stillWanted && !stillWanted()) return;
      const key = r => (r.countryiso3code === "WLD" || (r.country && r.country.id === "1W")) ? "WLD" : r.country && r.country.id;
      const P = new Map();
      if (pop) (pop[1] || []).forEach(r => { if (r.value) P.set(key(r) + r.date, Number(r.value)); });
      const byC = new Map(); let name = "";
      ((ser && ser[1]) || []).forEach(r => {
        if (r.value == null) return; const k = key(r); if (!k) return;
        if (!name && r.indicator) name = r.indicator.value;
        let v = Number(r.value);
        if (per) { const pp = P.get(k + r.date); if (!pp) return; v = v / pp * 1e6; }
        if (!byC.has(k)) byC.set(k, new Map()); byC.get(k).set(Number(r.date), v);
      });
      data = { name, byC };
      if (ser && ser.__staleAt) stale = { t: ser.__staleAt };
      else if (byC.size) LG.set("wbc", bkey, { name, byC: mapsOut(byC) }, 60);
    } catch (e) {
      const hit = LG.get("wbc", bkey);
      if (!hit) { el.querySelector(".wbc-chart").innerHTML = `<div class="na">${esc(e.bad ? t("wst.badCode", { code }) : t("wst.err", { msg: e.message }))}</div>`; continue; }
      data = { name: hit.d.name, byC: mapsIn(hit.d.byC) }; stale = { t: hit.t };
    }
    const { name, byC } = data;
    const noWorld = /^(no|non|false|0)$/i.test(el.dataset.world || "");
    const keys = [...ctry.filter(c => byC.has(c)), ...(byC.has("WLD") && !noWorld ? ["WLD"] : [])];
    const box = el.querySelector(".wbc-chart");
    el.querySelector(".wbc-src").innerHTML = `${esc(t("w.src"))} · <a href="https://data.worldbank.org/indicator/${encodeURIComponent(code)}" target="_blank" rel="noopener">${esc(name || code)}</a>${per ? " · " + esc(t("wbc.perMillion")) : ""}`
      + (stale ? `<br><span class="stale">${esc(t("stale.note", { src: t("src.wb"), date: fmtWhen(stale.t) }))}</span>` : "");
    if (!keys.length || !window.echarts) { box.innerHTML = `<div class="na">${esc(t("na.wtrend"))}</div>`; continue; }
    const ys = [...new Set(keys.flatMap(k => [...byC.get(k).keys()]))].sort((a, b) => a - b);
    const yv = []; for (let y = ys[0]; y <= ys[ys.length - 1]; y++) yv.push(y);
    box.innerHTML = ""; box.style.height = "320px";
    const th = T(), ax = axisCommon(th), pal = WB_PAL(th);
    const c = echarts.init(box, null, { renderer: "canvas" }); WBC.push(c);
    c.setOption({
      animationDuration: 500, color: pal, grid: { left: 8, right: 16, top: 36, bottom: 8, containLabel: true },
      legend: { top: 0, left: 0, textStyle: { color: th.ink, fontSize: 12 }, icon: "roundRect", itemWidth: 12, itemHeight: 4 },
      tooltip: { trigger: "axis", ...tip(th), valueFormatter: v => fmtV(v) },
      xAxis: { type: "category", data: yv, boundaryGap: false, ...ax, splitLine: { show: false } },
      yAxis: { type: "value", scale: true, ...ax, axisLine: { show: false }, axisLabel: { ...ax.axisLabel, formatter: v => fmtV(v) } },
      series: keys.map((k, i) => ({ name: k === "WLD" ? t("w.world") : cname(k), type: "line", connectNulls: true, symbolSize: 5, showSymbol: yv.length < 30,
        data: yv.map(y => byC.get(k).has(y) ? byC.get(k).get(y) : null),
        ...(k === "WLD" ? { lineStyle: { type: "dashed", width: 1.5, color: th.muted }, itemStyle: { color: th.muted } } : { lineStyle: { width: 2.2 }, itemStyle: { color: pal[i % pal.length] } }) }))
    });
  }
}
window.addEventListener("resize", () => WBC.forEach(c => c.resize()));
function renderCustom(id) {
  const tab = CUSTOM.find(x => x.id === id); if (!tab) return;
  renderFileInto($("customBody"), pickLang(tab.file), () => MODE === "custom:" + id);
}
function drawCustomTabs() {
  document.querySelectorAll("#tabs [data-custom]").forEach(b => { const tab = CUSTOM.find(x => x.id === b.dataset.custom); if (tab) b.textContent = pickLang(tab.title) || tab.id; });
}
async function loadSite() {
  let r;
  try { r = await fetch("site.json", { cache: "no-store" }); } catch { return; }   // preview or local file: nothing to load
  if (!r.ok) return;
  let j;
  try { j = JSON.parse(await r.text()); }
  catch (e) { $("siteBanner").innerHTML = t("site.err", { msg: esc(e.message) }); $("siteBanner").hidden = false; return; }
  SITE = j;
  if (j.colors || j.darkColors) applyColors(j.colors, j.darkColors);
  if (j.about) SITE_CONFIG.about = { ...(SITE_CONFIG.about || {}), ...j.about };
  if (typeof j.siteName === "string" && j.siteName.trim()) { SITE_CONFIG.siteName = j.siteName.trim(); SITE_CONFIG.siteNameAccent = typeof j.siteNameAccent === "string" ? j.siteNameAccent : ""; }
  else if (typeof j.siteNameAccent === "string") SITE_CONFIG.siteNameAccent = j.siteNameAccent;
  ["logo", "logoHeight", "logoOnly", "favicon"].forEach(k => { if (j[k] != null && j[k] !== "") SITE_CONFIG[k] = j[k]; });
  if (j.texts) ["fr", "en"].forEach(l => Object.assign(I18N[l], (j.texts && j.texts[l]) || {}));
  (j.hideTabs || []).forEach(name => { const b = $(BUILTIN_TABS[name]); if (b) b.hidden = true; });
  const aboutBtn = $("tabAbout");
  (j.tabs || []).forEach(tab => {
    if (!tab || !tab.id || !tab.file) return;
    const id = String(tab.id).toLowerCase().replace(/[^a-z0-9-]/g, "-");
    if (CUSTOM.some(x => x.id === id) || ["about", "worldbank", "settings", "sidebar", "customize", "upgrade", "downloads"].includes(id)) return;
    CUSTOM.push({ id, title: tab.title || id, file: tab.file });
    const b = document.createElement("button");
    b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", "false"); b.dataset.custom = id;
    b.addEventListener("click", () => setMode("custom:" + id));
    if (tab.after === "about" || !aboutBtn) $("tabs").appendChild(b); else $("tabs").insertBefore(b, aboutBtn);
  });
  applyStatic();
  const wantLang = j.defaultLang;
  if ((wantLang === "fr" || wantLang === "en") && !store.get("lang", "") && wantLang !== LANG) setLang(wantLang);
  const h = location.hash.slice(1);
  if (h && CUSTOM.some(x => x.id === h)) setMode("custom:" + h);
  else if (MODE === "about") renderAbout();
  else {
    const cur = { live: "tabLive", pat: "tabPat", wb: "tabWb", file: "tabFile" }[MODE];
    if (cur && $(cur).hidden) {
      const first = [...document.querySelectorAll("#tabs button")].find(x => !x.hidden);
      if (first) first.click();
    } else if (MODE === "live" && j.texts) run();
  }
}
$("file").addEventListener("change", e => { addFiles([...e.target.files]); e.target.value = ""; });
const drop = $("drop");
["dragenter", "dragover"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add("over"); }));
["dragleave", "drop"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove("over"); }));
drop.addEventListener("drop", e => addFiles([...e.dataTransfer.files]));

/* ---------- site colors (site.json "colors" and "darkColors") ---------- */
const COLOR_KEYS = ["main", "second", "third", "background", "panels", "text"];
const COLOR_DEFAULT = { main: "#1C6E8C", second: "#B4741C", third: "#2F7D5B", background: "#F2F5F6", panels: "#FFFFFF", text: "#13222B" };
const DARK_DEFAULT = { background: "#0D161B", panels: "#14212A", text: "#E2EBEE" };
const isHex = v => typeof v === "string" && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v.trim());
const hex6 = v => { v = v.trim(); return (v.length === 4 ? "#" + [...v.slice(1)].map(x => x + x).join("") : v).toUpperCase(); };
const rgbOf = h => [1, 3, 5].map(i => parseInt(hex6(h).slice(i, i + 2), 16));
/* mix(a, b, w): w = share of color b (0..1) */
const mix = (a, b, w) => "#" + rgbOf(a).map((x, i) => Math.round(x * (1 - w) + rgbOf(b)[i] * w).toString(16).padStart(2, "0")).join("").toUpperCase();
const pickColors = (o, base) => { const r = { ...base }; Object.keys(o || {}).forEach(k => { if (COLOR_KEYS.includes(k) && isHex(o[k])) r[k] = hex6(o[k]); }); return r; };
function colorVars(c, dark) {
  const v = dark
    ? { paper: c.background, surface: c.panels, ink: c.text, muted: mix(c.text, c.background, .4), line: mix(c.text, c.background, .85),
        accent: c.main, "accent-2": mix(c.main, "#FFFFFF", .4), "accent-soft": mix(c.main, c.panels, .75), ochre: c.second, "ochre-soft": mix(c.second, c.panels, .75),
        wb: c.third, "wb-soft": mix(c.third, c.panels, .75) }
    : { paper: c.background, surface: c.panels, ink: c.text, muted: mix(c.text, c.background, .45), line: mix(c.text, c.background, .85),
        accent: c.main, "accent-2": mix(c.main, "#000000", .35), "accent-soft": mix(c.main, "#FFFFFF", .82), ochre: c.second, "ochre-soft": mix(c.second, "#FFFFFF", .75),
        wb: c.third, "wb-soft": mix(c.third, "#FFFFFF", .8) };
  return Object.entries(v).map(([k, x]) => `--${k}:${x}`).join(";");
}
function applyColors(light, dark) {
  const L = pickColors(light, COLOR_DEFAULT);
  const D = pickColors(dark, { ...DARK_DEFAULT, main: mix(L.main, "#FFFFFF", .35), second: mix(L.second, "#FFFFFF", .25), third: mix(L.third, "#FFFFFF", .3) });
  let el = $("siteColors");
  if (!el) { el = document.createElement("style"); el.id = "siteColors"; document.head.appendChild(el); }
  const dv = colorVars(D, true);
  el.textContent = `:root{${colorVars(L, false)}}\n@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){${dv};color-scheme:dark}}\n:root[data-theme="dark"]{${dv};color-scheme:dark}`;
  try { rerender(); } catch {}
  return L;
}

/* ======================================================================
   AI ASSISTANT (through the site's proxy, Cloudflare Workers AI)
   1) "Ask the AI": a request in plain language is turned into the form's criteria; the visitor checks them, then runs.
   2) "Summary of the results": one or two paragraphs written from the indicators displayed (figures only, no records).
   Shown only when the proxy reports that Workers AI is enabled.
   ====================================================================== */
let AI_OK = false;
const SUMFOR = {};   // which result set each summary was written for
async function aiCheck() {
  AI_OK = false;
  if (cfg.worker) { try { const j = await (await fetch(cfg.worker + "/health")).json(); AI_OK = !!j.ai; } catch {} }
  document.querySelectorAll(".ai-only").forEach(el => { el.hidden = !AI_OK; });
}
async function aiCall(body) {
  const r = await fetch(cfg.worker + "/ai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, lang: LANG }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || "HTTP " + r.status), { status: r.status });
  return j;
}
const aiErrText = e => e.status === 429 ? t("ai.limit") : e.status === 503 ? t("ai.off") : t("ai.err", { msg: e.message });
const okCountry = c => { const u = unify(String(c || "").toUpperCase()); return ISO.includes(u) ? u : null; };
function applyCriteria(mode, c) {
  const setYears = (a, b) => { if (c.year_from) { $(a).value = c.year_from; $(b).value = c.year_to || CUR_YEAR; } else if (c.year_to) $(b).value = c.year_to; };
  if (mode === "live") {
    $("q").value = c.topic || "";
    SELECTED = [...new Set((c.countries || []).map(okCountry).filter(Boolean))]; pubChips.draw();
    $("q2").value = c.compare_topic || "";
    $("c2").value = c.compare_country && okCountry(c.compare_country) ? cname(okCountry(c.compare_country)) : "";
    setYears("y1", "y2");
    $("type").value = c.type || ""; $("oaOnly").checked = !!c.open_access;
    if (c.compare_topic || c.compare_country) { const d = document.querySelector("#liveControls details"); if (d) d.open = true; }
    return t("btn.analyze");
  }
  if (mode === "patents") {
    $("pq").value = c.keywords || ""; $("pap").value = c.applicant || "";
    $("pclsType").value = c.code_type === "ipc" ? "ipc" : "cpc"; $("pcls").value = (c.codes || []).join(", ");
    PSEL = [...new Set((c.jurisdictions || []).map(x => resolveOffice(x)).filter(Boolean))]; patChips.draw();
    setYears("py1", "py2");
    return t("btn.analyze");
  }
  $("aqTopic").value = c.topic || "";
  AQC = [...new Set((c.countries || []).map(okCountry).filter(Boolean))]; aqChips.draw();
  setYears("aqY1", "aqY2");
  $("aqQScopus").value = c.scopus_query || ""; $("aqQWos").value = c.wos_query || "";
  if (c.scopus_query || c.wos_query) $("aqAdv").open = true;
  return t("aq.go");
}
document.querySelectorAll(".nlbar").forEach(bar => {
  const mode = bar.dataset.nl, input = bar.querySelector(".nlq"), btn = bar.querySelector(".nlgo"), msg = bar.querySelector(".nlmsg");
  const go = async () => {
    const text = input.value.trim();
    if (!text) { msg.className = "nlmsg err"; msg.textContent = t("ai.nlEmpty"); input.focus(); return; }
    btn.disabled = true; msg.className = "nlmsg"; msg.textContent = t("ai.nlWait");
    try {
      const { criteria } = await aiCall({ task: "parse", mode, text });
      const label = applyCriteria(mode, criteria || {});
      msg.className = "nlmsg ok"; msg.textContent = t("ai.nlDone", { exp: (criteria && criteria.explanation) || "", btn: label }).trim();
    } catch (e) { msg.className = "nlmsg err"; msg.textContent = aiErrText(e); }
    finally { btn.disabled = false; }
  };
  btn.addEventListener("click", go);
  input.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); go(); } });
});

/* --- summary: compact figures sent to the model (never the records themselves) --- */
const topN = (arr, n, nameFn) => (arr || []).slice(0, n).map(([k, v]) => [nameFn ? nameFn(k) : k, v]);
function sumData(view) {
  if (view === "pat") {
    const d = PDATA; if (!d) return null;
    return {
      dataset: "patents" + (d.source === "sample" ? " (Espacenet sample, counted in families)" : " (EPO publications)"),
      criteria: { keywords: d.ps.q, codes: d.ps.codes, applicant: d.ps.applicant, jurisdictions: d.ps.countries, period: [d.ps.y1, d.ps.y2] },
      total: d.total, per_year: d.byYear, top_offices: topN(d.byOffice, 10, officeName),
      top_applicants: topN(d.topApplicants, 10), applicant_countries: topN(d.byApplicantCountry, 10, cname),
      top_classification_codes: topN(d.topCodes, 10), sample_size_for_applicants_and_codes: d.sampleN || null
    };
  }
  if (view === "wb") {
    const d = WDATA; if (!d) return null;
    const series = {}; d.byC.forEach((m, k) => { const ys = [...m.keys()].sort((a, b) => a - b); if (ys.length) series[k === "WLD" ? "World" : cname(k)] = { first: [ys[0], m.get(ys[0])], last: [ys[ys.length - 1], m.get(ys[ys.length - 1])] }; });
    return {
      dataset: "World Bank indicator", indicator: d.name, code: d.s.code, period: [d.s.y1, d.s.y2], values_by_country: series,
      world_ranking_top10: topN(d.ranking.map(r => [r[0], r[1]]), 10, cname),
      ranks_of_selected: d.s.countries.map(c => { const i = d.ranking.findIndex(r => r[0] === c); return [cname(c), i >= 0 ? i + 1 : null]; })
    };
  }
  const d = DATA; if (!d || d.demo) return null;
  const hi = hIndex(d.works || []);
  const out = {
    dataset: d.mode === "file" ? "publications from imported files (" + [...new Set(FILES.map(f => f.base))].join(", ") + ")" : "publications (OpenAlex)",
    period: d.range, total_publications: d.total, per_year: d.years,
    h_index: d.hExact != null ? d.hExact : hi.h, top_countries: topN(d.countries, 10, cname),
    top_institutions: topN(d.inst, 8), top_journals: topN(d.sources, 8), top_fields: topN(d.fields, 8), open_access: d.oa
  };
  if (d.mode !== "file") {
    out.criteria = { topic: d.main.q, countries: (d.main.countries || []).map(cname) };
    if (d.cpp) out.citations_per_publication_estimate = Math.round(d.cpp.v * 10) / 10;
    if (d.cmp && d.years2) out.comparison = { topic: d.cmp.q, countries: (d.cmp.countries || []).map(cname), per_year: d.years2 };
    if (d.intl != null) out.international_collaboration = d.intl;
  } else {
    out.citations_per_publication = Math.round((d.works || []).reduce((a, w) => a + w.cites, 0) / Math.max(1, (d.works || []).length) * 10) / 10;
    out.g_index = hi.g;
  }
  return out;
}
/* a summary stays visible as long as the same results are shown (same criteria and totals) */
function sumSig(view, d) {
  if (!d) return "";
  if (view === "pat") return JSON.stringify([d.ps, d.total, d.source]);
  if (view === "wb") return JSON.stringify([d.s, d.name]);
  return JSON.stringify([d.mode, d.total, d.range, d.main && d.main.q, d.main && d.main.countries, d.cmp, FILES.length]);
}
function sumClear(view, data) {
  if (SUMFOR[view] && SUMFOR[view] === sumSig(view, data)) return;
  SUMFOR[view] = null;
  const box = document.querySelector("#sum-" + view + " .sumtext"); if (box) box.innerHTML = "";
}
document.querySelectorAll(".sumgo").forEach(btn => btn.addEventListener("click", async () => {
  const view = btn.dataset.sum, box = document.querySelector("#sum-" + view + " .sumtext");
  if ((view === "pat" && PDATA && PDATA.loading) || (view === "pub" && $("grid").classList.contains("loading"))) { box.innerHTML = `<p class="err">${esc(t("ai.sumLoading"))}</p>`; return; }
  const data = sumData(view); if (!data) return;
  btn.disabled = true; box.innerHTML = `<p class="note">${esc(t("ai.sumWait"))}</p>`;
  try {
    const { summary } = await aiCall({ task: "summary", mode: view === "pat" ? "patents" : view === "wb" ? "wb" : (DATA.mode === "file" ? "file" : "live"), data });
    box.innerHTML = String(summary || "").split(/\n\s*\n/).map(p => `<p>${esc(p.trim())}</p>`).join("");
    SUMFOR[view] = sumSig(view, view === "pat" ? PDATA : view === "wb" ? WDATA : DATA);
  } catch (e) { box.innerHTML = `<p class="err">${esc(aiErrText(e))}</p>`; }
  finally { btn.disabled = false; }
}));

/* ---------- CSV copy ---------- */
function csv(rows) { return rows.map(r => r.map(v => { const s = String(v ?? ""); return /[",;\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(",")).join("\n"); }
document.querySelectorAll("[data-copy]").forEach(b => b.addEventListener("click", async () => {
  const k = b.dataset.copy;
  if (k === "pcountries" ? !PDATA : !DATA) return;
  const text = k === "pcountries"
    ? csv([["rank", "code", PVIEW, "patents", "share"], ...LAST_PROWS.map(([c, n, d], i) => [i + 1, c, officeName(c), n, (n / d).toFixed(4)])])
    : k === "countries"
    ? csv([["rank", "code", "country", "publications", "share"], ...LAST_ROWS.map(([c, n, d], i) => [i + 1, c, cname(c), n, (n / d).toFixed(4)])])
    : csv([["rank", "title", "year", "citations", "doi", "source", "databases"], ...DATA.works.map((w, i) => [i + 1, w.title, w.year, w.cites, w.doi || "", w.source, w.bases ? w.bases.join(" + ") : ""])]);
  const old = b.textContent;
  try { await navigator.clipboard.writeText(text); b.textContent = t("m.copied"); } catch { b.textContent = t("m.copyFail"); }
  setTimeout(() => b.textContent = old, 1600);
}));

/* ---------- settings ---------- */
// The proxy field only shows a URL the visitor typed; the site's own proxy is used by default.
$("oaKey").value = cfg.key; $("workerUrl").value = store.get("worker") || ""; $("viaWorker").checked = cfg.viaWorker;
$("scopusKey").value = store.get("scopusKey", "") || ""; $("wosKey").value = store.get("wosKey", "") || "";
$("wosKind").value = store.get("wosKind", "starter") === "expanded" ? "expanded" : "starter";
$("btnSettings").addEventListener("click", () => { const el = $("settings"); el.hidden = !el.hidden; $("btnSettings").setAttribute("aria-expanded", String(!el.hidden)); });
function saveSettings() {
  store.set("oaKey", $("oaKey").value.trim()); store.set("worker", $("workerUrl").value.trim()); store.set("viaWorker", $("viaWorker").checked ? "1" : "0");
  store.set("scopusKey", $("scopusKey").value.trim()); store.set("wosKey", $("wosKey").value.trim()); store.set("wosKind", $("wosKind").value);
  CACHE.clear();
}
$("saveSettings").addEventListener("click", () => {
  saveSettings(); aiCheck();
  const has = k => store.get(k, "").trim() ? t("set.present") : t("set.absent");
  $("settingsMsg").innerHTML = `<div class="ok">${esc(t("set.savedKeys", { s: has("scopusKey"), w: has("wosKey") }))}</div>`;
  if (MODE === "live") run(); else if (MODE === "pat") runPat();
});
/* Tests the site proxy, the Scopus key (directly) and the Web of Science key (through the proxy). */
$("testWorker").addEventListener("click", async () => {
  saveSettings();
  const box = $("settingsMsg"), lines = [], show = () => { box.innerHTML = lines.join(""); };
  box.innerHTML = `<div class="na">${esc(t("set.testing"))}</div>`;
  const w = cfg.worker;
  try {
    const r = await fetch(w + "/health"); const j = await r.json();
    lines.push(aqLine("ok", t("tst.proxyOk", { epo: j.epo ? t("set.yes") : t("set.no"), oa: j.openalex ? t("set.keyYes") : t("set.keyNo") })));
  } catch { lines.push(aqLine("err", t("tst.proxyKo"))); }
  show();
  const sk = store.get("scopusKey", "").trim();
  if (!sk) lines.push(aqLine("na", t("tst.noKey", { b: "Scopus" })));
  else {
    const base = "https://api.elsevier.com/content/search/scopus?query=" + encodeURIComponent("TITLE-ABS-KEY(water)") + "&apiKey=" + encodeURIComponent(sk);
    try {
      const r = await fetch(base + "&count=200&cursor=*", { headers: { Accept: "application/json" } });
      if (r.ok) lines.push(aqLine("ok", t("tst.scopusOk", { lvl: t("tst.scopusFull") })));
      else if (r.status === 400 || r.status === 403) {
        const r2 = await fetch(base + "&count=1", { headers: { Accept: "application/json" } });
        lines.push(r2.ok ? aqLine("ok", t("tst.scopusOk", { lvl: t("tst.scopusLtd") })) : r2.status === 429 ? aqLine("ok", t("tst.quota", { b: "Scopus" })) : aqLine("err", t("tst.refused", { b: "Scopus", s: r2.status })));
      } else if (r.status === 429) lines.push(aqLine("ok", t("tst.quota", { b: "Scopus" })));
      else lines.push(aqLine("err", t("tst.refused", { b: "Scopus", s: r.status })));
    } catch (e) { lines.push(aqLine("err", t("tst.err", { b: "Scopus", msg: e.message }))); }
  }
  show();
  const wk = store.get("wosKey", "").trim();
  if (!wk) lines.push(aqLine("na", t("tst.noKey", { b: "Web of Science" })));
  else {
    const xp = store.get("wosKind", "starter") === "expanded", kn = xp ? "Expanded" : "Starter";
    try {
      const r = await fetch(xp ? w + "/wos/expanded?databaseId=WOS&count=1&firstRecord=1&usrQuery=" + encodeURIComponent("TS=(water)")
        : w + "/wos/documents?db=WOS&limit=1&q=" + encodeURIComponent("TS=(water)"), { headers: { "X-ApiKey": wk } });
      if (r.ok) lines.push(aqLine("ok", t("tst.wosOk", { k: kn })));
      else if (r.status === 404) lines.push(aqLine("err", t("tst.wosOld")));
      else if (r.status === 429) lines.push(aqLine("ok", t("tst.quota", { b: "Web of Science" })));
      else if (r.status === 401 || r.status === 403) lines.push(aqLine("err", t("tst.wosWrongKind", { k: kn, s: r.status })));
      else lines.push(aqLine("err", t("tst.refused", { b: "Web of Science", s: r.status })));
    } catch { lines.push(aqLine("err", t("tst.wosOld"))); }
  }
  show();
});

/* ---------- auto refresh ---------- */
$("auto").value = store.get("auto", "0");
function setAuto() {
  clearInterval(timer); const m = Number($("auto").value); store.set("auto", String(m));
  if (m > 0) timer = setInterval(() => { if (document.hidden) return; if (MODE === "live") run(true); else if (MODE === "pat") runPat(); }, m * 60000);
}
$("auto").addEventListener("change", setAuto);

/* ---------- language ---------- */
function setLang(l) {
  if (l === LANG) return;
  LANG = l; store.set("lang", l); nf = new Intl.NumberFormat(LOC());
  applyStatic(); fillDatalists(); fillWbIndicators(); pubChips.draw(); patChips.draw(); wbChips.draw(); aqChips.draw();
  if ($("c2").value.trim()) { const c = resolveCountryInput($("c2").value); if (c) $("c2").value = cname(c); }
  if (MODE === "live") run();
  else if (MODE === "pat") runPat();
  else if (MODE === "wb") runWb();
  else if (MODE === "about") renderAbout();
  else if (MODE.startsWith("custom:")) renderCustom(MODE.slice(7));
  else if (FILES.length) refreshFiles();
  else setStatus("", t("st.chooseFile"));
}
document.querySelectorAll(".lang button").forEach(b => b.addEventListener("click", () => setLang(b.dataset.lang)));

/* ---------- theme ---------- */
const rerender = () => { Object.values(charts).forEach(c => c.clear()); renderAll(); if (PDATA) renderPat(); if (WDATA) renderWb(); if (WBC.length && MODE.startsWith("custom:")) renderWbBlocks($("customBody"), () => MODE.startsWith("custom:")); };
try { matchMedia("(prefers-color-scheme: dark)").addEventListener("change", rerender); } catch {}
new MutationObserver(rerender).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

/* ---------- startup ---------- */
applyStatic(); fillDatalists();
let restored = false;
try {
  const last = JSON.parse(store.get("last", "null"));
  if (last && typeof last === "object") {
    restored = true;
    $("q").value = last.q || ""; $("q2").value = last.q2 || ""; $("y1").value = last.y1 || 2005; $("type").value = last.type || ""; $("oaOnly").checked = !!last.oa;
    SELECTED = Array.isArray(last.countries) ? last.countries.filter(c => ISO.includes(c)) : [];
    $("c2").value = last.c2 ? cname(last.c2) : "";
  }
} catch {}
if (!restored) { $("q").value = ""; SELECTED = ["CA"]; $("c2").value = cname("FR"); }
try {
  const pl = JSON.parse(store.get("plast", "null"));
  if (pl && typeof pl === "object") { $("pq").value = pl.q || ""; $("pap").value = pl.applicant || ""; $("pcls").value = (pl.codes || []).join(", "); $("pclsType").value = pl.clsType === "ipc" ? "ipc" : "cpc"; $("py1").value = pl.y1 || 2005; PSEL = (pl.countries || []).filter(c => ISO.includes(c)); }
  else $("pq").value = "";
} catch {}
try {
  const wl = JSON.parse(store.get("wlast", "null"));
  if (wl && typeof wl === "object") {
    if (Array.isArray(wl.countries)) WSEL = wl.countries.filter(c => ISO.includes(c));
    if (wl.y1) $("wy1").value = wl.y1;
    if (wl.code) { fillWbIndicators(); if (WB_IND.some(r => r[1] === wl.code)) $("wind").value = wl.code; else { $("wind").value = "_other"; $("wcode").value = wl.code; } }
  }
} catch {}
fillWbIndicators(); $("wy2").value = CUR_YEAR;
pubChips.draw(); patChips.draw(); wbChips.draw();
$("qform").addEventListener("submit", e => { e.preventDefault(); run(); });
setAuto();
// The open tab is kept in the address (#patents, #worldbank, #import, #about…), so reloading the page stays on it.
aiCheck();
{ const start = ({ "#about": "about", "#worldbank": "wb", "#patents": "pat", "#import": "file" })[location.hash];
  if (start) setMode(start); else run(); }
loadSite();
})();
