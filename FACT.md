# Fact check: ghg-emissions-by-country

Claims (README "What stands out", and PACK.md):

- GCB-estimated world fossil CO2, 2025: 38,995 MtCO2, +9.9% on 2015 (35,486). It fell year-on-year only in 2020 after 2015; 2025 is the highest year in the series (1850-2025).
- 2015 to 2025, territorial: China +24.9% to 12,417 MtCO2, share of world 28.0% to 31.8%; India +43.6% to 3,203; US -6.2% to 5,036; EU27 -22.0% to 2,405.
- 2024 consumption vs territorial: EU27 3,261 vs 2,412 (+35.2%); US +10.9%; China -12.2%.
- PACK only: EDGAR world methane 7,197 Mt CO2e (1990) to 9,547 (2025), +32.7%.

World here is the GCB "World" row, which includes international aviation and shipping. Shares are of that total.

Recompute (run in the dataset root; plain Node, reads only the two CSVs):

```sh
node -e 'const fs=require("fs");const rd=f=>fs.readFileSync(f,"utf8").trim().split("\n").slice(1).map(l=>[...l.matchAll(/("([^"]*)"|[^,]*)(,|$)/g)].slice(0,-1).map(x=>x[2]??x[1]));const g=rd("data/gcb-fossil-co2.csv"),e=rd("data/edgar-non-co2-ghg.csv");const v=(c,y,i=4)=>{const r=g.find(r=>r[0]==c&&r[3]==String(y));return r&&r[i]!==""?+r[i]:null};const pct=(a,b)=>(100*(a/b-1)).toFixed(1);const sh=(c,y)=>(100*v(c,y)/v("World",y)).toFixed(1);const W=g.filter(r=>r[0]=="World").map(r=>[+r[3],+r[4]]);const top=W.reduce((a,b)=>b[1]>a[1]?b:a);const out={world2015:v("World",2015),world2025:v("World",2025),worldChange:pct(v("World",2025),v("World",2015)),worldMaxYear:top[0],worldYears:[W[0][0],W[W.length-1][0]],worldFellAfter2015:W.filter(([y])=>y>2015).filter(([y,x])=>x<v("World",y-1)).map(([y])=>y)};for(const c of["China","India","USA","EU27"])out[c]={t2015:v(c,2015),t2025:v(c,2025),change:pct(v(c,2025),v(c,2015)),share2015:sh(c,2015),share2025:sh(c,2025),cons2024:v(c,2024,5),terr2024:v(c,2024),consVsTerr2024:pct(v(c,2024,5),v(c,2024))};const ew=y=>e.find(r=>r[0]=="World"&&r[3]==String(y));out.edgarWorldCH4={1990:+ew(1990)[4],2025:+ew(2025)[4],change:pct(+ew(2025)[4],+ew(1990)[4])};out.rows={gcb:g.length,edgar:e.length};console.log(JSON.stringify(out,null,1))'
```

Output:

```
{
 "world2015": 35485.729,
 "world2025": 38995.106,
 "worldChange": "9.9",
 "worldMaxYear": 2025,
 "worldYears": [
  1850,
  2025
 ],
 "worldFellAfter2015": [
  2020
 ],
 "China": {
  "t2015": 9941.315,
  "t2025": 12417.494,
  "change": "24.9",
  "share2015": "28.0",
  "share2025": "31.8",
  "cons2024": 10892.651,
  "terr2024": 12401.107,
  "consVsTerr2024": "-12.2"
 },
 "India": {
  "t2015": 2230.039,
  "t2025": 3203.407,
  "change": "43.6",
  "share2015": "6.3",
  "share2025": "8.2",
  "cons2024": 2659.909,
  "terr2024": 3175.552,
  "consVsTerr2024": "-16.2"
 },
 "USA": {
  "t2015": 5366.323,
  "t2025": 5035.562,
  "change": "-6.2",
  "share2015": "15.1",
  "share2025": "12.9",
  "cons2024": 5446.677,
  "terr2024": 4911.72,
  "consVsTerr2024": "10.9"
 },
 "EU27": {
  "t2015": 3082.744,
  "t2025": 2405.117,
  "change": "-22.0",
  "share2015": "8.7",
  "share2025": "6.2",
  "cons2024": 3260.866,
  "terr2024": 2412.038,
  "consVsTerr2024": "35.2"
 },
 "edgarWorldCH4": {
  "1990": 7196.843,
  "2025": 9546.806,
  "change": "32.7"
 },
 "rows": {
  "gcb": 39124,
  "edgar": 11872
 }
}
```

Things to check:

- The 2015 and 2025 China/US/India/World values against the GCB 2026 workbook (`archive/gcb/National_Fossil_Carbon_Emissions_2026_v0.1.xlsx`, sheet "Territorial Emissions", MtC) x 3.664, or against `archive/gcb/GCB2026v11_MtCO2_flat.csv` column Total (World there is "Global").
- That "highest year in the series" holds for the World row across 1850-2025 (`worldMaxYear`), and that the only post-2015 fall is 2020 (`worldFellAfter2015`).
- The licence quotes in `archive/PROVENANCE.md` against https://edgar.jrc.ec.europa.eu/report_2026 ("Conditions of use") and the ICOS metadata at https://meta.icos-cp.eu/objects/Zwy3Vk45XdhwcM2gGmo2QuPw; and that leaving out EDGAR CO2 (IEA-EDGAR, CC BY-NC-ND 4.0) is the right call.
- EDGAR uses AR5 GWP-100 (dataset page, "Sources and references"). The specific factors are not printed on the page and are not stated in this dataset.
