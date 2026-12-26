World fossil CO2 emissions reached a record 39 billion tonnes in 2025, 10% more than in 2015, the year of the Paris Agreement. Annual emissions for about 200 countries: fossil CO2 since 1850 from the Global Carbon Budget, and methane, nitrous oxide and fluorinated gases since 1970 from EDGAR.

## Coverage and sources

Greenhouse gas emissions by country and year from the two main open global sources, kept as separate tables because they measure different things. The Global Carbon Budget 2026 gives fossil carbon dioxide (CO2) for 219 source-defined country and territory entries from 1850 to 2025, both where it is emitted (territorial) and, from 1990, where the goods and services it went into are consumed. EDGAR 2026, from the European Commission's Joint Research Centre, gives the other greenhouse gases (methane, nitrous oxide and fluorinated gases) for 208 source-defined country and territory entries from 1970 to 2025, in CO2-equivalent. Neither table includes land-use change (deforestation and other land use, land-use change and forestry, LULUCF).

This complements the older core dataset [co2-fossil-by-nation](https://datahub.io/core/co2-fossil-by-nation), whose main CDIAC-FF table covers 1751-2020 in thousand tonnes of carbon. This dataset uses the 2026 releases and extends to 2025, with fossil CO2 in million tonnes of CO2 and a separate non-CO2 table in million tonnes of CO2-equivalent. It also includes consumption-based fossil CO2 estimates.

## What stands out

The GCB's country file, used here, puts world fossil CO2 emissions at 38,995 million tonnes in 2025 (its headline figure is lower, about 38.4 billion, because it takes off the CO2 that cement slowly reabsorbs), 9.9% more than the 35,486 million tonnes of 2015, the year the Paris Agreement was adopted. It dipped only in 2020, the pandemic year, and 2025 is the highest year in the series, which starts in 1850. Over the same ten years China's territorial emissions rose 24.9%, to 12,417 million tonnes, and its share of the world total went from 28.0% to 31.8%. India's rose 43.6%, to 3,203 million tonnes. The US fell 6.2%, to 5,036 million tonnes, and the EU27 fell 22.0%, to 2,405 million tonnes.

Where goods are consumed changes the picture. In 2024, the latest year with country-level consumption-based estimates, the EU27's consumption emissions (3,261 million tonnes) were 35.2% higher than its territorial emissions (2,412), and those of the US 10.9% higher; China's were 12.2% lower, because part of what it emits goes into exports.

## Data

### `data/gcb-fossil-co2.csv`: fossil CO2, Global Carbon Budget 2026

One row per source-defined country, territory or aggregate and year: 39,124 rows. Territorial emissions cover 1850-2025 for 219 country and territory entries, World and EU27; International Aviation, International Shipping and Statistical Difference cover 1950-2025. Country consumption-based emissions and transfers cover 1990-2024 for 119 countries and the EU27, and 2003-2024 for Norway. Some entries combine territories, for example Monaco within France and San Marino within Italy.

- `country`: name as used by the Global Carbon Budget (for example `USA`, `Russia`, `Viet Nam`), or one of the groups above.
- `iso3`: country code supplied by the GCP fossil CO2 dataset 2026v11, generally ISO 3166-1 alpha-3. Kosovo uses the source-specific code KSV. Empty for aggregate and international-transport rows.
- `type`: `country`, `world`, `group` (EU27: its 27 current members, summed for every year), `international transport` (bunker fuels for international aviation and shipping, which no country is assigned) or `statistical difference` (the GCB's published statistical-difference series, retained as supplied rather than recomputed from this table).
- `year`: calendar year.
- `territorial_mtco2`: fossil CO2 emitted within the territory, million tonnes of CO2 (MtCO2). In the GCB's words, "National estimates include emissions from fossil fuel combustion and oxidation and cement production and excludes emissions from bunker fuels. World totals include emissions from bunker fuels."
- `consumption_mtco2`: consumption-based fossil CO2, MtCO2: territorial emissions minus emissions embodied in exports plus emissions embodied in imports, computed by the GCB "as in Peters et al. (2011), using 'Territorial Emissions' as reference". For World and international transport the GCB publishes it equal to territorial.
- `transfers_mtco2`: values from the GCB's "Emissions Transfers" sheet, converted from MtC to MtCO2 without changing their sign. The workbook gives no formula. In 4,188 of the 4,365 country-years that have all three values they equal territorial minus consumption within rounding, so a positive value generally means a net exporter of embodied emissions. The other 177 differ, for example China 2024: transfers 1,421.876 against territorial minus consumption 1,508.456. Source values are retained as supplied; calculate the balance from the territorial and consumption columns when that is the quantity needed.

The GCB publishes these in million tonnes of carbon (MtC). They are converted here with the GCB's own factor, 1 MtC = 3.664 MtCO2, and rounded to 3 decimals. The territorial values match the GCP's own MtCO2 file (Andrew and Peters, 2026v11) within rounding for all 23,126 overlapping populated observations checked by `scripts/build.mjs`. These are CO2 mass quantities; no GWP weighting is applied. The AR5 GWP-100 basis applies only to the EDGAR CO2-equivalent resource.

### `data/edgar-non-co2-ghg.csv`: methane, nitrous oxide and F-gases, EDGAR 2026

One row per country (or group) and year, 1970-2025: 11,872 rows for 208 countries and territories plus World, EU27, International Aviation and International Shipping.

- `country`: name as used by EDGAR. A few EDGAR entries combine territories, for example "France and Monaco", "Italy, San Marino and the Holy See", "Serbia and Montenegro" and "Sudan and South Sudan".
- `edgar_code`: EDGAR's country code (ISO 3166-1 alpha-3 for most; EDGAR's own for combined entries such as `SCG`); empty for rows that are not a country.
- `type`: `country`, `world` (EDGAR's GLOBAL TOTAL, including international transport), `group` (EU27) or `international transport`.
- `year`: calendar year.
- `ch4_mtco2e`, `n2o_mtco2e`, `fgases_mtco2e`: methane, nitrous oxide and fluorinated gases, million tonnes of CO2-equivalent, using the 100-year global warming potentials (GWP-100) of the IPCC Fifth Assessment Report (AR5), as EDGAR states. Values are summed over the available source sectors and rounded to 3 decimals: eight sectors for methane and nitrous oxide (power industry, industrial combustion, buildings, transport, fuel production, processes, agriculture, waste), and Processes only for F-gases. EDGAR excludes land use, land-use change and forestry, large-scale biomass burning and wildfires.

## Caveats

- **Not one total.** The two tables are not designed to be added together. GCB fossil CO2 plus EDGAR non-CO2 gives a rough all-gas total excluding land use, but the sources differ in method, country boundaries and treatment of some sectors.
- **No EDGAR CO2.** EDGAR's CO2 for fuel combustion (IEA-EDGAR CO2) is licensed CC BY-NC-ND 4.0, which is not an open licence, so EDGAR's CO2 and its all-gas totals are left out. Use the GCB table for CO2.
- **Land use excluded in both.** The GCB publishes national land-use change emissions in a separate file, and EDGAR publishes preliminary LULUCF estimates in its report data; neither is included.
- **CO2-equivalent depends on the metric.** With AR5 GWP-100, methane counts for less than over a 20-year horizon; other choices (AR6 values, GWP-20) give different CO2e numbers.
- **Estimates can be revised.** The GCB figures come from the v0.1 national workbook. The 2025 values in both tables are source estimates and may be revised. Neither CSV contains observations for 2026.
- **Splits of former states are estimated.** In the GCB data, countries that formed later are given values for earlier years by splitting the former state using "the shares of emissions in the first year after the countries are disaggregated (e.g., 1992 for the Former Soviet Union)".
- **Names and borders differ** between the two sources (for example "USA" in GCB, "United States" in EDGAR). Join on `iso3` / `edgar_code` with care.

## Source and licence

- **Global Carbon Budget 2026**, Global Carbon Project: National fossil carbon emissions v2026 (`National_Fossil_Carbon_Emissions_2026_v0.1.xlsx`), from the GCB data hub, https://globalcarbonbudget.org/data-hub/the-latest-gcb-data-2026/, also held by the ICOS Carbon Portal as "Supplemental data of Global Carbon Budget 2026", doi:10.18160/GCP-2026. Cite: Friedlingstein et al., Global Carbon Budget 2026, and for consumption emissions Peters, Davis and Andrew (2012), Biogeosciences 9, 3247-3276. ISO codes and a cross-check from Andrew, R. M. and Peters, G. P., The Global Carbon Project's fossil CO2 emissions dataset, 2026v11, https://zenodo.org/records/23667912. Licence: Creative Commons Attribution 4.0 (CC BY 4.0), as stated by the ICOS Carbon Portal for the GCB 2026 supplemental data and on the Zenodo record.
- **EDGAR_2026_GHG**, European Commission, Joint Research Centre: GHG emissions of all world countries, 2026 report, data file `EDGAR_2026_GHG_booklet_2026.xlsx`, https://edgar.jrc.ec.europa.eu/report_2026; definitions at https://edgar.jrc.ec.europa.eu/dataset_ghg2026. Licence: "Unless otherwise noted, all material owned by the European Union is licensed under the Creative Commons Attribution 4.0 International (CC BY 4.0) licence." Credit: © European Union 2026, European Commission, Joint Research Centre (JRC), EDGAR (Emissions Database for Global Atmospheric Research) Community GHG database, version EDGAR_2026_GHG (2026).

Changes made here: tables reshaped to one row per country and year, GCB values converted from MtC to MtCO2, EDGAR sectors summed by gas, GCB regional groupings other than World and EU27 dropped. This dataset as a whole is offered under CC BY 4.0; please credit the Global Carbon Project and the European Commission JRC (EDGAR).

This is a frozen snapshot taken on 2026-11-29 from the 2026 releases of both sources (both are updated once a year). `scripts/fetch.mjs` downloads the source files into `archive/` and `scripts/build.mjs` rebuilds both CSVs from them.
