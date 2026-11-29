// Download the source files this dataset is built from into archive/, unchanged.
//   node scripts/fetch.mjs        (no dependencies; Node 18+)
//
// Global Carbon Budget 2026 (Global Carbon Project):
//   - National_Fossil_Carbon_Emissions_2026_v0.1.xlsx: national fossil CO2,
//     territorial, consumption-based and transfers, MtC/yr (GCB data hub).
//   - GCB2026v11_MtCO2_flat.csv + metadata: Andrew & Peters fossil CO2 dataset,
//     territorial only, MtCO2/yr, with ISO codes (Zenodo record 23667912).
//     Used for ISO 3166-1 alpha-3 codes and to cross-check the xlsx.
//   - ICOS Carbon Portal metadata for the same xlsx (licence: CC BY 4.0).
//   - The GCB 2026 data hub page (fair-use statement).
// EDGAR (European Commission, JRC), release EDGAR_2026_GHG:
//   - EDGAR_2026_GHG_booklet_2026.xlsx: GHG emissions by country, sector and gas.
//   - The report and dataset pages (conditions of use).
//
// Already-downloaded files are kept (delete a file to fetch it again).

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ARCHIVE = join(dirname(fileURLToPath(import.meta.url)), "..", "archive");
const HEADERS = { "User-Agent": "datahub-commons-refresh/1.0 (+https://github.com/datasets; hello@datahub.io)" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const FILES = [
  ["gcb/National_Fossil_Carbon_Emissions_2026_v0.1.xlsx", "https://globalcarbonbudget.org/download/3703/?tmstv=1793961822"],
  ["gcb/GCB2026v11_MtCO2_flat.csv", "https://zenodo.org/api/records/23667912/files/GCB2026v11_MtCO2_flat.csv/content"],
  ["gcb/GCB2026v11_MtCO2_flat_metadata.json", "https://zenodo.org/api/records/23667912/files/GCB2026v11_MtCO2_flat_metadata.json/content"],
  ["gcb/zenodo-record-23667912.json", "https://zenodo.org/api/records/23667912"],
  ["gcb/icos-object-Zwy3Vk45XdhwcM2gGmo2QuPw.json", "https://meta.icos-cp.eu/objects/Zwy3Vk45XdhwcM2gGmo2QuPw", { Accept: "application/json" }],
  ["gcb/gcb-data-hub-2026.html", "https://globalcarbonbudget.org/data-hub/the-latest-gcb-data-2026/"],
  ["edgar/EDGAR_2026_GHG_booklet_2026.xlsx", "https://edgar.jrc.ec.europa.eu/booklet/EDGAR_2026_GHG_booklet_2026.xlsx"],
  ["edgar/edgar-report_2026.html", "https://edgar.jrc.ec.europa.eu/report_2026"],
  ["edgar/edgar-dataset_ghg2026.html", "https://edgar.jrc.ec.europa.eu/dataset_ghg2026"],
];

const sources = [];
for (const [file, url, extra = {}] of FILES) {
  const path = join(ARCHIVE, file);
  mkdirSync(dirname(path), { recursive: true });
  if (!existsSync(path)) {
    await sleep(1000);
    const res = await fetch(url, { headers: { ...HEADERS, ...extra } });
    if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
    writeFileSync(path, Buffer.from(await res.arrayBuffer()));
  }
  const buf = readFileSync(path);
  const sha256 = createHash("sha256").update(buf).digest("hex");
  sources.push({ file, url, bytes: buf.length, sha256 });
  console.log(`${file}  ${buf.length} bytes  ${sha256}`);
}
writeFileSync(join(ARCHIVE, "sources.json"), JSON.stringify({ retrieved: new Date().toISOString().slice(0, 10), sources }, null, 2) + "\n");
