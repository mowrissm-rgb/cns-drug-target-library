# -*- coding: utf-8 -*-
"""Build the library's JSON data from one or more study folders under source/.

Each study folder holds the Table*.csv files produced by the analysis pipeline.
Adding a second study is: drop its CSVs in source/<ID>/, add it to STUDIES, rerun.
"""
import os, sys, csv, io, json, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, OUT = os.path.join(ROOT, "source"), os.path.join(ROOT, "data")

STUDIES = [
    {"id": "CNS-I", "label": "CNS set I",
     "description": "Centrally acting drugs across eight therapeutic areas: general and "
                    "local anaesthetics, sedative-hypnotics, anxiolytics, antiepileptics, "
                    "antipsychotics and antidepressants."},
    {"id": "CNS-II", "label": "CNS set II",
     "description": "Centrally acting drugs across ten therapeutic areas: antiparkinson "
                    "agents, anti-dementia agents, CNS stimulants, opioid analgesics and "
                    "antagonists, an antimigraine agent, antiseizure and neuropathic-pain "
                    "agents, antidepressants, muscle relaxants and dependence pharmacotherapy."},
]

SOURCES = [
    {"name": "SwissTargetPrediction", "role": "target prediction",
     "licence": "CC BY 4.0 on Licensed Materials; site terms also apply",
     "licence_status": "redistribution consent requested from SIB, not yet granted",
     "url": "http://www.swisstargetprediction.ch/",
     "citation": "Daina A, Michielin O, Zoete V. Nucleic Acids Res. 2019;47(W1):W357-W364. "
                 "doi:10.1093/nar/gkz382"},
    {"name": "ChEMBL", "role": "curated mechanism of action",
     "licence": "CC BY-SA 3.0", "licence_status": "confirmed",
     "url": "https://www.ebi.ac.uk/chembl/",
     "citation": "Zdrazil B, et al. Nucleic Acids Res. 2024;52(D1):D1180-D1192. "
                 "doi:10.1093/nar/gkad1004"},
    {"name": "UniProt", "role": "protein identity and function",
     "licence": "not yet verified", "licence_status": "not verified; affects the protein function text only",
     "url": "https://www.uniprot.org/",
     "citation": "UniProt Consortium. Nucleic Acids Res. 2023;51(D1):D523-D531. "
                 "doi:10.1093/nar/gkac1052"},
    {"name": "STRING", "role": "protein-protein association network",
     "licence": "CC BY 4.0", "licence_status": "confirmed",
     "url": "https://string-db.org/",
     "citation": "Szklarczyk D, et al. Nucleic Acids Res. 2023;51(D1):D638-D646. "
                 "doi:10.1093/nar/gkac1000"},
]

INCLUDE_UNIPROT_TEXT = os.environ.get("UNIPROT_TEXT", "1") == "1"


def tidy(t):
    """UniProt function text arrives truncated mid-word in the source tables.
    Cut back to the last complete sentence, or failing that the last whole word."""
    t = (t or "").strip()
    if not t:
        return ""
    if t[-1] in ".!?":
        return t
    cut = max(t.rfind(". "), t.rfind(".\n"))
    if cut > 80:
        return t[:cut + 1]
    cut = t.rfind(" ")
    return (t[:cut].rstrip(" ,;:-") + " \u2026") if cut > 40 else t


def rows(study, pattern):
    d = os.path.join(SRC, study)
    hit = [f for f in sorted(os.listdir(d)) if f.startswith(pattern)]
    if not hit:
        return []
    with io.open(os.path.join(d, hit[0]), encoding="utf8", newline="") as fh:
        return list(csv.DictReader(fh))


def num(v, cast=float, default=None):
    try:
        return cast(v)
    except (TypeError, ValueError):
        return default


compounds, targets, assoc, pairs, inter, enrich = [], {}, [], [], [], []

for st in STUDIES:
    s = st["id"]
    if not os.path.isdir(os.path.join(SRC, s)):
        print("skip (no folder):", s)
        continue

    for r in rows(s, "Table1"):
        compounds.append({
            "id": s + "/" + r["Drug"], "study": s, "code": r["Code"], "name": r["Drug"],
            "class": r["Pharmacological class"],
            "n_returned": num(r["Targets returned"], int, 0),
            "n_strong": num(r["Targets p>=0.5"], int, 0),
            "max_p": num(r["Max probability"]),
            "reliable": r["Reliable"].strip().lower() in ("yes", "true", "1"),
            "moa": r.get("Known MoA (ChEMBL)", "").strip(),
        })

    for r in rows(s, "Table2"):
        g = r["Gene"]
        t = targets.setdefault((s, g), {
            "id": s + "/" + g, "study": s,
            "gene": g, "name": r["Target name"], "uniprot": r["UniProt"],
            "chembl": r["ChEMBL"], "n_drugs": 0,
            "classes": [], "drugs": [],
            "function": tidy(r.get("Molecular / physiological function (UniProt)", ""))
                        if INCLUDE_UNIPROT_TEXT else "",
        })
        t["n_drugs"] += num(r["No. of drugs (p>=0.5)"], int, 0)
        for c in [x.strip() for x in r["Pharmacological classes"].split(";") if x.strip()]:
            if c not in t["classes"]:
                t["classes"].append(c)
        for dnm in [x.strip() for x in r["Drugs"].split(";") if x.strip()]:
            if dnm not in t["drugs"]:
                t["drugs"].append(dnm)

    for r in rows(s, "Table3"):
        assoc.append({
            "study": s, "drug": r["Drug"], "class": r["Pharmacological class"],
            "gene": r["Gene"], "uniprot": r["UniProt"],
            "p": num(r["Probability"]),
            "action": r.get("Known action (ChEMBL)", "").strip(),
        })

    for r in rows(s, "Table4"):
        pairs.append({
            "study": s, "a": r["Drug A"], "ca": r["Class A"],
            "b": r["Drug B"], "cb": r["Class B"],
            "overlap": num(r["Weighted overlap"]),
            "same": r["Same class"].strip().lower() in ("yes", "true", "1"),
            "n": num(r["Shared targets (p>=0.5)"], int, 0),
            "shared": [x.strip() for x in r["Shared target genes"].split(";") if x.strip()],
        })

    for r in rows(s, "Table6"):
        enrich.append({
            "study": s, "category": r["Category"], "term": r["Term ID"],
            "desc": r["Description"],
            "observed": num(r["Observed"], int, 0),
            "background": num(r["Background"], int, 0),
            "strength": num(r["Strength"]), "fdr": num(r["FDR"]),
        })

    for r in rows(s, "Table7"):
        inter.append({"study": s, "a": r["Protein A"], "b": r["Protein B"],
                      "score": num(r["STRING combined score"])})

tlist = sorted(targets.values(), key=lambda t: (-t["n_drugs"], t["gene"], t["study"]))
genes_distinct = len({t["gene"] for t in tlist})
meta = {
    "name": "CNS Drug-Target Library",
    "version": "2.0.0",
    "built": datetime.date.today().isoformat(),
    "studies": [dict(st, n_compounds=sum(1 for c in compounds if c["study"] == st["id"]))
                for st in STUDIES],
    "counts": {"compounds": len(compounds), "targets": len(tlist),
               "genes": genes_distinct,
               "associations": len(assoc), "pairs": len(pairs),
               "interactions": len(inter), "enrichment": len(enrich)},
    "threshold": 0.5,
    "uniprot_text_included": INCLUDE_UNIPROT_TEXT,
    "sources": SOURCES,
}

os.makedirs(OUT, exist_ok=True)
for fn, obj, pretty in (("meta", meta, True), ("compounds", compounds, False),
                        ("targets", tlist, False), ("associations", assoc, False),
                        ("pairs", pairs, False), ("interactions", inter, False),
                        ("enrichment", enrich, False)):
    with io.open(os.path.join(OUT, fn + ".json"), "w", encoding="utf8") as fh:
        json.dump(obj, fh, ensure_ascii=False, indent=2 if pretty else None,
                  separators=None if pretty else (",", ":"))
    kb = os.path.getsize(os.path.join(OUT, fn + ".json")) / 1024
    n = len(obj) if isinstance(obj, list) else 1
    print("%-14s %5d records  %8.1f KB" % (fn + ".json", n, kb))
