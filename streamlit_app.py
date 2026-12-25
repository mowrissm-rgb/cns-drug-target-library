# -*- coding: utf-8 -*-
"""CNS Drug-Target Library - Streamlit front end.

Reads the same data/*.json files the website uses, so the two never drift apart.

    pip install -r requirements.txt
    streamlit run streamlit_app.py

Point it at a remote copy instead of the local folder with:

    DATA_URL=https://<user>.github.io/<repo>/data streamlit run streamlit_app.py
"""
import json
import os
import urllib.request

import pandas as pd
import streamlit as st

DATA_URL = os.environ.get("DATA_URL", "").rstrip("/")
HERE = os.path.dirname(os.path.abspath(__file__))
FILES = ("meta", "compounds", "targets", "associations", "pairs",
         "interactions", "enrichment")

st.set_page_config(page_title="CNS Drug-Target Library", page_icon="🧬",
                   layout="wide", initial_sidebar_state="expanded")


@st.cache_data(show_spinner="Loading the library…")
def load():
    """Every file, from the local folder or from DATA_URL."""
    db = {}
    for name in FILES:
        if DATA_URL:
            with urllib.request.urlopen(f"{DATA_URL}/{name}.json", timeout=60) as r:
                db[name] = json.loads(r.read().decode("utf8"))
        else:
            path = os.path.join(HERE, "data", name + ".json")
            if not os.path.exists(path):
                st.error(
                    f"`data/{name}.json` is missing. Build it first with\n\n"
                    "    python scripts/build_data.py"
                )
                st.stop()
            with open(path, encoding="utf8") as fh:
                db[name] = json.load(fh)
    for k in FILES[1:]:
        db[k] = pd.DataFrame(db[k])
    return db


DB = load()
META = DB["meta"]
THRESHOLD = META.get("threshold", 0.5)

# ----------------------------------------------------------------- sidebar
st.sidebar.title("CNS Drug–Target Library")
st.sidebar.caption(f"v{META['version']} · built {META['built']}")

studies = ["All studies"] + [s["id"] for s in META["studies"]]
study = st.sidebar.selectbox(
    "Study", studies,
    help="\n\n".join(f"**{s['id']}** — {s['label']}, {s['n_compounds']} compounds. "
                     f"{s['description']}" for s in META["studies"]),
)


def scope(df):
    """Restrict a table to the selected study."""
    if study == "All studies" or "study" not in df.columns:
        return df
    return df[df["study"] == study]


compounds = scope(DB["compounds"])
targets = scope(DB["targets"])
assoc = scope(DB["associations"])
pairs = scope(DB["pairs"])
inter = scope(DB["interactions"])
enrich = scope(DB["enrichment"])

st.sidebar.metric("Compounds", len(compounds))
st.sidebar.metric("Shared targets", len(targets))
st.sidebar.metric("Associations", f"{len(assoc):,}")
st.sidebar.divider()
st.sidebar.info(
    "**Predictions, not measurements.** Every association is a computational "
    "prediction of *binding*. It says nothing about whether a compound activates "
    "or inhibits its target, nor whether the target is engaged at therapeutic "
    "concentrations. Treat each entry as a hypothesis to be tested."
)

# ----------------------------------------------------------------- header
st.title("CNS Drug–Target Library")
st.caption(
    f"{len(compounds)} compounds · {len(targets)} shared targets · "
    f"{len(assoc):,} associations at p ≥ {THRESHOLD}"
    + ("" if study == "All studies" else f" · {study}")
)

tabs = st.tabs(["Compounds", "Targets", "Associations", "Drug pairs",
                "Enrichment", "About & downloads"])

# ----------------------------------------------------------------- compounds
with tabs[0]:
    left, right = st.columns([2, 3])
    with left:
        klass = st.multiselect("Pharmacological class",
                               sorted(compounds["class"].unique()), key="c_class")
    with right:
        text = st.text_input("Filter compounds", key="c_text",
                             placeholder="name, class or mechanism…")
    view = compounds
    if klass:
        view = view[view["class"].isin(klass)]
    if text:
        mask = view.apply(lambda r: text.lower() in " ".join(
            str(r[c]) for c in ("name", "class", "moa")).lower(), axis=1)
        view = view[mask]
    st.caption(f"{len(view)} of {len(compounds)}")
    st.dataframe(
        view[["study", "name", "class", "n_returned", "n_strong", "max_p", "moa"]],
        width="stretch", hide_index=True,
        column_config={
            "study": st.column_config.TextColumn("Study", width="small"),
            "name": "Compound", "class": "Class",
            "n_returned": st.column_config.NumberColumn("Targets returned"),
            "n_strong": st.column_config.NumberColumn(f"At p ≥ {THRESHOLD}"),
            "max_p": st.column_config.ProgressColumn("Max probability",
                                                     min_value=0.0, max_value=1.0,
                                                     format="%.3f"),
            "moa": "Curated mechanism (ChEMBL)",
        },
    )

    st.subheader("Look at one compound")
    pick = st.selectbox("Compound", sorted(compounds["name"].unique()), key="c_pick")
    rows = compounds[compounds["name"] == pick]
    for _, c in rows.iterrows():
        st.markdown(f"**{c['name']}** · {c['class']} · `{c['study']}`")
        a, b, d = st.columns(3)
        a.metric("Targets returned", int(c["n_returned"]))
        b.metric(f"At p ≥ {THRESHOLD}", int(c["n_strong"]))
        d.metric("Max probability", f"{c['max_p']:.3f}")
        st.caption("Curated mechanism: " + (c["moa"] or "not curated in ChEMBL"))
        mine = assoc[(assoc["drug"] == c["name"]) & (assoc["study"] == c["study"])]
        st.dataframe(mine[["gene", "p", "action"]].sort_values("p", ascending=False),
                     width="stretch", hide_index=True,
                     column_config={"gene": "Target", "action": "Curated action",
                                    "p": st.column_config.ProgressColumn(
                                        "Probability", min_value=0.0, max_value=1.0,
                                        format="%.3f")})

# ----------------------------------------------------------------- targets
with tabs[1]:
    text = st.text_input("Filter by gene, protein or drug", key="t_text")
    view = targets
    if text:
        q = text.lower()
        view = view[view.apply(
            lambda r: q in (str(r["gene"]) + str(r["name"]) + " ".join(r["drugs"])).lower(),
            axis=1)]
    st.caption(f"{len(view)} of {len(targets)}")
    show = view.copy()
    show["classes"] = show["classes"].apply("; ".join)
    show["drugs"] = show["drugs"].apply("; ".join)
    st.dataframe(show[["study", "gene", "name", "n_drugs", "classes", "uniprot", "drugs"]],
                 width="stretch", hide_index=True,
                 column_config={"study": st.column_config.TextColumn("Study", width="small"),
                                "gene": "Gene", "name": "Protein",
                                "n_drugs": "Compounds", "classes": "Classes",
                                "uniprot": "UniProt", "drugs": "Drugs"})

    st.subheader("Look at one target")
    gene = st.selectbox("Gene", sorted(targets["gene"].unique()), key="t_pick")
    for _, t in targets[targets["gene"] == gene].iterrows():
        st.markdown(f"### {t['gene']} · `{t['study']}`")
        st.caption(t["name"])
        if t.get("function"):
            st.write(t["function"])
        st.markdown(
            f"[UniProt](https://www.uniprot.org/uniprotkb/{t['uniprot']}) · "
            f"[STRING](https://string-db.org/cgi/network?identifiers={t['gene']}&species=9606)"
        )
        hits = assoc[(assoc["gene"] == t["gene"]) & (assoc["study"] == t["study"])]
        st.dataframe(hits[["drug", "class", "p", "action"]].sort_values("p", ascending=False),
                     width="stretch", hide_index=True,
                     column_config={"drug": "Compound", "class": "Class",
                                    "action": "Curated action",
                                    "p": st.column_config.ProgressColumn(
                                        "Probability", min_value=0.0, max_value=1.0,
                                        format="%.3f")})
        ints = inter[(inter["study"] == t["study"]) &
                     ((inter["a"] == t["gene"]) | (inter["b"] == t["gene"]))]
        if len(ints):
            ints = ints.assign(partner=ints.apply(
                lambda r: r["b"] if r["a"] == t["gene"] else r["a"], axis=1))
            st.caption(f"{len(ints)} STRING interaction partners at confidence ≥ 0.400")
            st.dataframe(ints[["partner", "score"]].sort_values("score", ascending=False),
                         width="stretch", hide_index=True,
                         column_config={"partner": "Partner", "score": "Combined score"})

# ----------------------------------------------------------------- associations
with tabs[2]:
    c1, c2, c3 = st.columns([2, 2, 1])
    pmin = c1.slider("Minimum probability", float(THRESHOLD), 1.0, float(THRESHOLD), 0.05)
    text = c2.text_input("Filter by drug or gene", key="a_text")
    only = c3.checkbox("Only with a curated action")
    view = assoc[assoc["p"] >= pmin]
    if only:
        view = view[view["action"].astype(bool)]
    if text:
        q = text.lower()
        view = view[view.apply(lambda r: q in (str(r["drug"]) + str(r["gene"])).lower(), axis=1)]
    st.caption(f"{len(view):,} of {len(assoc):,}")
    st.dataframe(view[["study", "drug", "class", "gene", "p", "action"]]
                 .sort_values("p", ascending=False),
                 width="stretch", hide_index=True,
                 column_config={"study": st.column_config.TextColumn("Study", width="small"),
                                "drug": "Compound", "class": "Class", "gene": "Target",
                                "action": "Curated action",
                                "p": st.column_config.ProgressColumn(
                                    "Probability", min_value=0.0, max_value=1.0,
                                    format="%.3f")})

# ----------------------------------------------------------------- pairs
with tabs[3]:
    c1, c2, c3 = st.columns([2, 2, 1])
    omin = c1.slider("Minimum weighted overlap", 0.0, 0.9, 0.0, 0.05)
    text = c2.text_input("Filter by compound", key="p_text")
    rel = c3.selectbox("Relationship", ["All pairs", "Different class only", "Same class only"])
    view = pairs[pairs["overlap"] >= omin]
    if rel == "Same class only":
        view = view[view["same"]]
    elif rel == "Different class only":
        view = view[~view["same"]]
    if text:
        q = text.lower()
        view = view[view.apply(lambda r: q in (str(r["a"]) + str(r["b"])).lower(), axis=1)]
    st.caption(f"{len(view):,} of {len(pairs):,}")
    show = view.copy()
    show["shared"] = show["shared"].apply(lambda g: "; ".join(g[:12]))
    st.dataframe(show[["study", "a", "b", "overlap", "n", "same", "shared"]]
                 .sort_values("overlap", ascending=False),
                 width="stretch", hide_index=True,
                 column_config={"study": st.column_config.TextColumn("Study", width="small"),
                                "a": "Compound A", "b": "Compound B",
                                "n": "Shared targets", "same": "Same class",
                                "shared": "Genes",
                                "overlap": st.column_config.ProgressColumn(
                                    "Weighted overlap", min_value=0.0, max_value=1.0,
                                    format="%.3f")})

# ----------------------------------------------------------------- enrichment
with tabs[4]:
    c1, c2 = st.columns([2, 3])
    cat = c1.multiselect("Category", sorted(enrich["category"].unique()), key="e_cat")
    text = c2.text_input("Filter by term", key="e_text")
    view = enrich
    if cat:
        view = view[view["category"].isin(cat)]
    if text:
        view = view[view["desc"].str.lower().str.contains(text.lower(), regex=False)]
    st.caption(f"{len(view):,} of {len(enrich):,}")
    st.dataframe(view[["study", "category", "desc", "observed", "background",
                       "strength", "fdr"]].sort_values("fdr"),
                 width="stretch", hide_index=True,
                 column_config={"study": st.column_config.TextColumn("Study", width="small"),
                                "category": "Category", "desc": "Term",
                                "observed": "Observed", "background": "Background",
                                "strength": "Strength",
                                "fdr": st.column_config.NumberColumn("FDR", format="%.2e")})

# ----------------------------------------------------------------- about
with tabs[5]:
    st.subheader("What this is")
    st.write(
        "A searchable library of computationally predicted protein targets for centrally "
        "acting drugs, assembled from ligand-similarity target prediction and annotated with "
        "curated mechanism data and protein interaction context. It holds "
        f"**{META['counts']['compounds']} compounds**, "
        f"**{META['counts']['targets']} shared-target records** "
        f"(**{META['counts'].get('genes', '')}** distinct genes) and "
        f"**{META['counts']['associations']:,} associations** at p ≥ {THRESHOLD}."
    )
    st.subheader("Studies")
    for s in META["studies"]:
        st.markdown(f"**{s['label']} ({s['id']})** — {s['n_compounds']} compounds. {s['description']}")
    st.info(
        "A drug or a gene that appears in more than one study is held once per study, so each "
        "row always carries the drug list, class list and counts of its own study."
    )

    st.subheader("Downloads")
    cols = st.columns(4)
    for i, name in enumerate(FILES):
        payload = (json.dumps(META, ensure_ascii=False, indent=2) if name == "meta"
                   else DB[name].to_csv(index=False))
        cols[i % 4].download_button(
            f"{name}.{'json' if name == 'meta' else 'csv'}", payload,
            file_name=f"{name}.{'json' if name == 'meta' else 'csv'}",
            mime="application/json" if name == "meta" else "text/csv",
            width="stretch", key=f"dl_{name}")

    st.subheader("Data sources and licensing")
    for s in META["sources"]:
        confirmed = "confirmed" in (s.get("licence_status") or "")
        body = (f"**{s['name']} — {s['role']}**  \nLicence: {s['licence']}"
                + ("" if confirmed else f"  \n**{s['licence_status']}**")
                + f"  \n{s['citation']}  \n{s['url']}")
        (st.success if confirmed else st.warning)(body)
