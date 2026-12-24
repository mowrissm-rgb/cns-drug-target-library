# CNS Drug–Target Library

A searchable library of computationally predicted protein targets for centrally
acting drugs, annotated with curated mechanism data and protein interaction
context.

**Status: built, not yet released.** See [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md)
before making this repository public — three data-licensing items are unresolved.

## What is in it

| | |
|---|---|
| Compounds | 44 |
| Shared protein targets | 75 |
| Drug–target associations at p ≥ 0.5 | 540 |
| Pairwise compound comparisons | 946 |
| Protein–protein interactions | 378 |
| Enriched functional terms | 495 |

Every association is a **prediction of binding**. It says nothing about whether a
compound activates or inhibits its target, and nothing about whether the target is
engaged at clinically achievable concentrations. Entries are hypotheses, not findings.

## Running it locally

The site is static — no build step, no framework, no dependencies. Browsers block
`fetch` from `file://`, so serve the folder over HTTP:

```
python -m http.server 8000
```

Then open <http://localhost:8000>.

## Publishing

See [DEPLOY.md](DEPLOY.md) for the full procedure. In short: the repository stays
private while the paper is under review, then on release day it goes public,
GitHub Pages serves the site, and a GitHub release mints a Zenodo DOI. Note that
on a free GitHub account Pages requires a public repository, so there is no
live-but-private option.

## Adding the second study

The data model carries a `study` field throughout, so a second set merges in
without restructuring.

1. Put that study's `Table1…Table7` CSVs in `source/<STUDY-ID>/`
2. Add the study to the `STUDIES` list at the top of `scripts/build_data.py`
3. Run `python scripts/build_data.py`

The JSON is rebuilt, counts and filters update themselves, and the About tab picks
up the new study automatically. Compounds appearing in both studies keep separate
rows; targets are merged across studies and record which studies they came from.

## Repository layout

```
index.html              the whole interface
assets/style.css        styling
assets/app.js           client logic, no dependencies
data/*.json             generated — do not edit by hand
source/<STUDY>/*.csv    inputs from the analysis pipeline
scripts/build_data.py   builds data/ from source/
docs/                   permission correspondence
```

## How the data was produced

Targets were predicted by ligand similarity with SwissTargetPrediction, filtered at
a probability of 0.5, annotated against ChEMBL for curated mechanism of action and
UniProt for protein identity and function, then submitted to STRING for
protein–protein association and functional enrichment analysis. Compounds were
compared using a probability-weighted Jaccard index of their target profiles.

## Sources

This library redistributes derived data from four resources. Each retains its own
licence and must be cited independently.

- **SwissTargetPrediction** — Daina A, Michielin O, Zoete V. *Nucleic Acids Res.*
  2019;47(W1):W357–W364. [doi:10.1093/nar/gkz382](https://doi.org/10.1093/nar/gkz382)
- **ChEMBL** — Zdrazil B, et al. *Nucleic Acids Res.* 2024;52(D1):D1180–D1192.
  [doi:10.1093/nar/gkad1004](https://doi.org/10.1093/nar/gkad1004)
- **UniProt** — UniProt Consortium. *Nucleic Acids Res.* 2023;51(D1):D523–D531.
  [doi:10.1093/nar/gkac1052](https://doi.org/10.1093/nar/gkac1052)
- **STRING** — Szklarczyk D, et al. *Nucleic Acids Res.* 2023;51(D1):D638–D646.
  [doi:10.1093/nar/gkac1000](https://doi.org/10.1093/nar/gkac1000)

## Licence

Code is MIT ([LICENSE](LICENSE)). Data is a separate question that is not yet
settled — see [LICENSE-DATA](LICENSE-DATA) and the release checklist.
