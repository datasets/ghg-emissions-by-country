// Build the two CSVs in data/ from the source files in archive/.
// Plain Node (18+), no dependencies. Deterministic: same archive in, same CSVs out.
//
//   data/gcb-fossil-co2.csv      Global Carbon Budget 2026, national fossil CO2:
//                                territorial, consumption-based and transfers, MtCO2
//   data/edgar-non-co2-ghg.csv   EDGAR_2026_GHG: CH4, N2O and F-gases by country,
//                                Mt CO2-equivalent, GWP-100 from IPCC AR5
//
// Sources and licences: see archive/PROVENANCE.md. EDGAR's CO2 (IEA-EDGAR CO2) is
// left out on purpose: its fuel-combustion part is licensed CC BY-NC-ND 4.0.
//
// Run from the dataset root: node scripts/build.mjs

import { readFileSync, writeFileSync } from "node:fs";
import { inflateRawSync } from "node:zlib";

// ---------- minimal xlsx reader (zip + sharedStrings + sheet XML) ----------
function unzip(buf) {
  let eocd = buf.length - 22;
  while (eocd >= 0 && buf.readUInt32LE(eocd) !== 0x06054b50) eocd--;
  if (eocd < 0) throw new Error("not a zip file");
  const n = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const files = new Map();
  for (let i = 0; i < n; i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error("bad central directory");
    const method = buf.readUInt16LE(p + 10), csize = buf.readUInt32LE(p + 20);
    const nlen = buf.readUInt16LE(p + 28), xlen = buf.readUInt16LE(p + 30), clen = buf.readUInt16LE(p + 32);
    const off = buf.readUInt32LE(p + 42);
    const name = buf.toString("utf8", p + 46, p + 46 + nlen);
    const start = off + 30 + buf.readUInt16LE(off + 26) + buf.readUInt16LE(off + 28);
    const raw = buf.subarray(start, start + csize);
    files.set(name, () => (method === 0 ? raw : method === 8 ? inflateRawSync(raw) : (() => { throw new Error(`zip method ${method}`); })()).toString("utf8"));
    p += 46 + nlen + xlen + clen;
  }
  return files;
}
const unxml = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&amp;/g, "&");
const colIndex = (ref) => { let n = 0; for (const ch of ref.match(/^[A-Z]+/)[0]) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };

function readXlsx(path) {
  const z = unzip(readFileSync(path));
  const shared = z.has("xl/sharedStrings.xml")
    ? [...z.get("xl/sharedStrings.xml")().matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => unxml([...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((t) => t[1]).join("")))
    : [];
  const wb = z.get("xl/workbook.xml")();
  const rels = z.get("xl/_rels/workbook.xml.rels")();
  const target = new Map([...rels.matchAll(/<Relationship\b[^>]*>/g)].map((m) => [m[0].match(/Id="([^"]+)"/)[1], m[0].match(/Target="([^"]+)"/)[1]]));
  const sheets = new Map();
  for (const m of wb.matchAll(/<sheet\b[^>]*>/g)) {
    const name = unxml(m[0].match(/name="([^"]*)"/)[1]);
    const rid = m[0].match(/r:id="([^"]+)"/)[1];
    const file = "xl/" + target.get(rid).replace(/^\/?xl\//, "");
    sheets.set(name, () => {
      const rows = [];
      for (const r of z.get(file)().matchAll(/<row\b[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g)) {
        const row = [];
        for (const c of (r[1] || "").matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
          const attrs = c[1], body = c[2] || "";
          const ref = attrs.match(/r="([A-Z]+)\d+"/)[1];
          const t = (attrs.match(/t="([^"]+)"/) || [])[1];
          let v = null;
          if (t === "inlineStr") v = unxml([...body.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((x) => x[1]).join(""));
          else {
            const vm = body.match(/<v>([\s\S]*?)<\/v>/);
            if (vm) v = t === "s" ? shared[+vm[1]] : t === "str" || t === "e" ? unxml(vm[1]) : t === "b" ? vm[1] === "1" : Number(vm[1]);
          }
          row[colIndex(ref)] = v;
        }
        rows.push(row);
      }
      return rows;
    });
  }
  return sheets;
}

const fmt = (x, d = 3) => {
  if (x === null || x === undefined) return "";
  const s = x.toFixed(d).replace(/\.?0+$/, "");
  return s === "-0" ? "0" : s;
};
const csvCell = (s) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);

// ---------- Global Carbon Budget 2026 ----------
const MTC_TO_MTCO2 = 3.664; // as stated in the GCB workbook: 1 MtC = 3.664 MtCO2
const gcb = readXlsx("archive/gcb/National_Fossil_Carbon_Emissions_2026_v0.1.xlsx");

function gcbSheet(name) {
  const rows = gcb.get(name)();
  const h = rows.findIndex((r) => r[0] == null && r[1] === "Afghanistan");
  if (h < 0) throw new Error(`${name}: header row not found`);
  const unitRow = rows.slice(0, h).find((r) => r[0] === "MtC/yr");
  if (!unitRow) throw new Error(`${name}: expected unit MtC/yr`);
  const names = rows[h];
  const out = new Map(); // name -> Map(year -> MtC)
  for (const r of rows.slice(h + 1)) {
    if (typeof r[0] !== "number") continue;
    for (let i = 1; i < names.length; i++) {
      if (!names[i]) continue;
      if (!out.has(names[i])) out.set(names[i], new Map());
      const v = r[i];
      if (v === null || v === undefined || v === "") continue;
      if (typeof v !== "number") throw new Error(`${name} ${names[i]} ${r[0]}: non-numeric ${v}`);
      out.get(names[i]).set(r[0], v);
    }
  }
  return out;
}
const terr = gcbSheet("Territorial Emissions");
const cons = gcbSheet("Consumption Emissions");
const trans = gcbSheet("Emissions Transfers");

// ISO codes and a cross-check from the Andrew & Peters flat file (same release, MtCO2).
const flat = readFileSync("archive/gcb/GCB2026v11_MtCO2_flat.csv", "utf8").replace(/^﻿/, "").trim().split("\n");
const parseCsvLine = (l) => [...l.matchAll(/("([^"]*(?:""[^"]*)*)"|[^,]*)(,|$)/g)].slice(0, -1).map((m) => (m[2] !== undefined ? m[2].replace(/""/g, '"') : m[1]));
const fh = parseCsvLine(flat[0]);
if (fh.slice(0, 5).join("|") !== "Country|ISO 3166-1 alpha-3|UN M49|Year|Total") throw new Error(`unexpected flat header ${fh}`);
const iso = new Map();
let checked = 0;
for (const l of flat.slice(1)) {
  const [country, iso3, , year, total] = parseCsvLine(l);
  iso.set(country, iso3);
  const x = terr.get(country)?.get(+year);
  if (total !== "" && x !== undefined) {
    if (Math.abs(x * MTC_TO_MTCO2 - Number(total)) > 1e-5 * Math.max(1, Math.abs(Number(total)))) throw new Error(`cross-check ${country} ${year}: xlsx ${x * MTC_TO_MTCO2} vs flat ${total}`);
    checked++;
  }
}

const GROUPS = { World: "world", EU27: "group", "International Shipping": "international transport", "International Aviation": "international transport", "Statistical Difference": "statistical difference" };
const gcbRows = [];
const entities = [...terr.keys()].filter((n) => iso.has(n) || n in GROUPS);
const dropped = [...terr.keys()].filter((n) => !entities.includes(n));
for (const name of entities) {
  const type = GROUPS[name] || "country";
  const code = type === "country" ? iso.get(name) || "" : ""; // GCB gives bunkers non-ISO codes (XIA, XIS): left empty
  if (type === "country" && !/^[A-Z]{3}$/.test(code)) throw new Error(`no ISO code for ${name}`);
  const years = new Set([...terr.get(name).keys(), ...(cons.get(name)?.keys() || []), ...(trans.get(name)?.keys() || [])]);
  for (const y of [...years].sort((a, b) => a - b)) {
    const t = terr.get(name).get(y), c = cons.get(name)?.get(y), tr = trans.get(name)?.get(y);
    const mt = (v) => (v === undefined ? null : v * MTC_TO_MTCO2);
    gcbRows.push([name, code, type, y, fmt(mt(t)), fmt(mt(c)), fmt(mt(tr))]);
  }
}
gcbRows.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[3] - b[3]));
writeFileSync("data/gcb-fossil-co2.csv",
  ["country,iso3,type,year,territorial_mtco2,consumption_mtco2,transfers_mtco2", ...gcbRows.map((r) => r.map((v) => csvCell(String(v))).join(","))].join("\n") + "\n");
const yrs = (m) => { const k = [...m.values()].flatMap((x) => [...x.keys()]); return `${Math.min(...k)}-${Math.max(...k)}`; };
console.log(`wrote data/gcb-fossil-co2.csv: ${gcbRows.length} rows, ${entities.length} entities; territorial ${yrs(terr)}, consumption ${yrs(cons)}; cross-checked ${checked} values against the flat file`);
console.log(`  GCB columns not kept (regional groupings): ${dropped.join(", ")}`);

// ---------- EDGAR_2026_GHG ----------
const edgar = readXlsx("archive/edgar/EDGAR_2026_GHG_booklet_2026.xlsx");
const bySector = edgar.get("GHG_by_sector_and_country")();
const hdr = bySector[0];
if (hdr.slice(0, 4).join("|") !== "Substance|Sector|EDGAR Country Code|Country") throw new Error(`unexpected EDGAR header ${hdr.slice(0, 4)}`);
const years = hdr.slice(4);
if (years[0] !== 1970 || years[years.length - 1] !== 2025) throw new Error(`unexpected EDGAR years ${years[0]}-${years[years.length - 1]}`);
const GASES = { GWP_100_AR5_CH4: "ch4", GWP_100_AR5_N2O: "n2o", "GWP_100_AR5_F-gases": "fgases" };
const agg = new Map(); // code -> {name, gas -> year -> sum}
const allGas = new Map(); // code -> year -> sum over every substance (incl. CO2), for the check below
for (const r of bySector.slice(1)) {
  if (!r[0]) continue;
  const [sub, , code, name] = r;
  if (!(sub in GASES) && sub !== "CO2") throw new Error(`unexpected substance ${sub}`);
  if (!allGas.has(code)) allGas.set(code, new Map());
  if (sub in GASES && !agg.has(code)) agg.set(code, { name, ch4: new Map(), n2o: new Map(), fgases: new Map() });
  years.forEach((y, i) => {
    const v = r[4 + i];
    if (v === null || v === undefined || v === "") return;
    if (typeof v !== "number") throw new Error(`EDGAR ${sub} ${code} ${y}: non-numeric ${v}`);
    allGas.get(code).set(y, (allGas.get(code).get(y) || 0) + v);
    if (sub in GASES) { const m = agg.get(code)[GASES[sub]]; m.set(y, (m.get(y) || 0) + v); }
  });
}
// Check: the sector sheet sums to EDGAR's own GHG totals sheet.
let totChecked = 0;
for (const r of edgar.get("GHG_totals_by_country")().slice(1)) {
  if (!r[0]) continue;
  years.forEach((y, i) => {
    const v = r[2 + i];
    if (typeof v !== "number") return;
    const s = allGas.get(r[0])?.get(y) ?? 0;
    if (Math.abs(s - v) > 1e-6 * Math.max(1, Math.abs(v))) throw new Error(`EDGAR totals check ${r[0]} ${y}: sectors ${s} vs total ${v}`);
    totChecked++;
  });
}
const etype = (code) => (code === "GLOBAL TOTAL" ? "world" : code === "EU27" ? "group" : code === "AIR" || code === "SEA" ? "international transport" : "country");
const edgarRows = [];
for (const [code, d] of agg) {
  const name = code === "GLOBAL TOTAL" ? "World" : d.name;
  for (const y of years) {
    const vals = ["ch4", "n2o", "fgases"].map((g) => d[g].get(y));
    if (vals.every((v) => v === undefined)) continue;
    edgarRows.push([name, etype(code) === "country" ? code : "", etype(code), y, ...vals.map((v) => fmt(v ?? null))]);
  }
}
edgarRows.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[3] - b[3]));
writeFileSync("data/edgar-non-co2-ghg.csv",
  ["country,edgar_code,type,year,ch4_mtco2e,n2o_mtco2e,fgases_mtco2e", ...edgarRows.map((r) => r.map((v) => csvCell(String(v))).join(","))].join("\n") + "\n");
console.log(`wrote data/edgar-non-co2-ghg.csv: ${edgarRows.length} rows, ${agg.size} entities, ${years[0]}-${years[years.length - 1]}; sector sheet matched ${totChecked} values of EDGAR's GHG totals sheet`);
