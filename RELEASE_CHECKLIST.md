# Release checklist

**The repository is now public**, at the owner's decision, with the SIB item below
still open. The site is live at
https://mowrissm-rgb.github.io/cns-drug-target-library/.

If SIB decline, undo it in one command — the site goes with it:

```
gh repo edit mowrissm-rgb/cns-drug-target-library --visibility private --accept-visibility-change-consequences
```

This applies to the Streamlit app as well. Deploying `streamlit_app.py` to
Streamlit Community Cloud, or anywhere else reachable from the internet, publishes
the data to anyone with the URL just as GitHub Pages would — a private source
repository does not change that. Run it locally until the blockers below are
cleared.

The build and the site are finished. What is not finished is permission to
redistribute the underlying data. Three items below are genuine blockers.

## Blockers

- [ ] **SwissTargetPrediction — written permission from SIB.**
      Their terms of use carry two clauses that conflict with each other for a
      project like this one. The "Licensed Materials" are offered under CC BY 4.0,
      which would permit redistribution. But the same page grants only a
      *Permitted Use* of "private study and internal research", forbids using the
      content "to provide similar or identical services", and states that no
      Content may be "distributed in any way ... for publication or distribution"
      without SIB's express prior written consent.
      A public, searchable drug-to-target lookup is arguably a "similar service".
      Their own citation clause does anticipate publishing *results* derived from
      the tool, so the paper itself is not in question — the searchable database is.
      **Action:** get consent in writing. SIB publish no email address for
      the tool, so this goes through their contact form at
      https://www.swisstargetprediction.ch/contact.php. A draft, the fallback
      routes and a note on keeping proof of submission are in
      `docs/permission-request.md`. Keep the reply.
      The request must cover **both** studies: 76 compounds in total, 44 in CNS-I
      and 32 in CNS-II, all predicted with the same tool. The letter in
      `docs/permission-request.md` is written for the situation as it now stands:
      it states that the dataset is already online and offers to take it down.

- [ ] **UniProt — licence not yet verified.**
      Every attempt to read uniprot.org/help/license returned a fallback page, a
      400 or a 500 while this was built, so the licence could not be confirmed
      from the source. UniProt is widely understood to be CC BY 4.0, but that was
      not verified here and should not be assumed.
      The affected content is the protein function text shown on target cards.
      **Action:** confirm the licence. If it cannot be confirmed, rebuild without
      that text — one command: `UNIPROT_TEXT=0 python scripts/build_data.py`.
      The site then links out to UniProt instead, and nothing else changes.

- [ ] **ChEMBL — decide the licence of the combined dataset.**
      ChEMBL is CC BY-SA 3.0, which carries a share-alike obligation. Under the
      3.0 legal code share-alike attaches to *Adaptations*, and a *Collection* is
      explicitly excluded — but a Collection requires the work to be included
      "in its entirety in unmodified form", and the ChEMBL-derived fields here
      have been extracted and reshaped, which points towards Adaptation.
      **Action:** either licence the dataset CC BY-SA 4.0 (the safe reading, and
      what `LICENSE-DATA` currently assumes), or take advice confirming the
      ChEMBL-derived fields can be separated.

## Before going public

- [x] Paper accepted, or a decision made that prior release is acceptable
      — released ahead of the paper, 25 December 2026
- [ ] Check the target journal's policy on prior public release of the dataset
- [ ] Add the paper's DOI to `CITATION.cff` and to the About tab
- [ ] Create the Zenodo deposit and add its DOI badge to the README
- [ ] Confirm every source citation in `data/meta.json` is correct and current
- [ ] Confirm the counts in `README.md` and `CITATION.cff` match the latest build
- [ ] Decide whether the Streamlit app is deployed too, and where
- [ ] Re-read the disclaimer on the About tab: predictions, not measurements

## Notes

STRING is settled: CC BY 4.0, redistribution of derived files explicitly
permitted with attribution, commercial use allowed. No action needed beyond
citation, which is already in place.
