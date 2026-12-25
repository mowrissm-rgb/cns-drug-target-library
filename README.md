# CNS Drug–Target Library

A searchable library of computationally predicted protein targets for centrally
acting drugs, annotated with curated mechanism data and protein interaction
context.

**Status: public, with one licensing item open.** SwissTargetPrediction's terms
permit private study and internal research and ask for SIB's written consent before
content is distributed for publication. That consent has been requested and not yet
granted. If you are SIB and object to this redistribution, open an issue or write to
the repository owner and it will be taken down the same day. See
[RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md) and [LICENSE-DATA](LICENSE-DATA).

## What is in it

Two studies, held side by side and filterable to either one.

| | CNS-I | CNS-II | Total |
|---|---|---|---|
| Compounds | 44 | 32 | 76 |
| Pharmacological classes | 7 | 10 | 16 distinct |
| Shared protein targets | 75 | 83 | 158 rows, 118 distinct genes |
| Drug–target associations at p ≥ 0.5 | 540 | 425 | 965 |
| Pairwise compound comparisons | 946 | 496 | 1,442 |
| Protein–protein interactions | 378 | 399 | 777 |
| Enriched functional terms | 495 | 559 | 1,054 |

CNS-I covers general and local anaesthetics, sedative-hypnotics, anxiolytics,
antiepileptics, antipsychotics and antidepressants. CNS-II covers antiparkinson and
anti-dementia agents, CNS stimulants, opioid analgesics and antagonists, an
antimigraine agent, antiseizure and neuropathic-pain agents, antidepressants, muscle
relaxants and dependence pharmacotherapy.

The two sets were analysed separately, so they are kept separate: a drug or gene in
both has one record per study, carrying that study's own counts and drug lists.
[DATA.md](DATA.md) explains the format in full.

Every association is a **prediction of binding**. It says nothing about whether a
compound activates or inhibits its target, and nothing about whether the target is
engaged at clinically achievable concentrations. Entries are hypotheses, not findings.

## Running it locally

**The website.** Static — no build step, no framework, no dependencies. Browsers
block `fetch` from `file://`, so serve the folder over HTTP:

```
python -m http.server 8000
```

Then open <http://localhost:8000>.

**The Streamlit app.** `streamlit_app.py` reads the same `data/*.json` files, so the
two never drift apart:

```
pip install -r requirements.txt
streamlit run streamlit_app.py
```

It runs unchanged on Streamlit Community Cloud: point it at this repository and at
`streamlit_app.py`, with no secrets and no configuration. To have it read a remote
copy of the data rather than the files beside it, set `DATA_URL` to the folder the
JSON is served from, for example
`DATA_URL=https://<user>.github.io/<repo>/data streamlit run streamlit_app.py`.

**Anywhere else.** The JSON files are flat arrays with stable keys and are
CORS-readable once published, so a notebook, an R script, Observable or a dashboard
can read them straight from the URL. See [DATA.md](DATA.md).

## Publishing

See [DEPLOY.md](DEPLOY.md) for the full procedure. In short: the repository stays
private while the paper is under review, then on release day it goes public,
GitHub Pages serves the site, and a GitHub release mints a Zenodo DOI. Note that
on a free GitHub account Pages requires a public repository, so there is no
live-but-private option.

## Adding another study

Every record carries a `study` field, so a further set merges in without
restructuring.

1. Put that study's `Table1…Table7` CSVs in `source/<STUDY-ID>/`
2. Add the study to the `STUDIES` list at the top of `scripts/build_data.py`
3. Run `python scripts/build_data.py`

The JSON is rebuilt, and the counts, the filters, the study selector and the About
tab all read the study list from `meta.json`, so neither the site nor the Streamlit
app needs changing.

## Repository layout

```
index.html              the whole web interface
assets/style.css        styling
assets/app.js           client logic, no dependencies
streamlit_app.py        Streamlit front end over the same data
requirements.txt        its two dependencies
data/*.json             generated — do not edit by hand
source/<STUDY>/*.csv    inputs from the analysis pipeline
scripts/build_data.py   builds data/ from source/
DATA.md                 the data format, for other platforms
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
