# Draft: permission request to SIB (SwissTargetPrediction)

## How to send it

SIB publish no email address for SwissTargetPrediction. Their Terms of Use
require "express prior written consent" for distribution but say nothing about
how to request it, and no address appears on the site, the Terms, the Molecular
Modelling Group pages or SIB's own contact page. The only official route is a
web form.

**Send it here:** https://www.swisstargetprediction.ch/contact.php — the tool's
own contact form, described on the page as being for "any question or feedback".

Paste the text below into the form's message field. Take a screenshot or keep a
copy of what you submit, since a form gives you no sent-items record.

Fallbacks if the form yields nothing after two or three weeks:

- SIB's contact form at https://www.sib.swiss/contact — a biodata services form,
  so a weaker fit, but it reaches the institute that the Terms name as the
  licensing authority
- The Molecular Modelling Group of the University of Lausanne, named on the site
  as the operator, led by Olivier Michielin and Vincent Zoete. No address for
  them is published; the University of Lausanne directory would be the route

Replace the three bracketed parts — your name, your position and your institution
— and send it. **Keep the reply with this repository**: it is the evidence that the
release is permitted.

**The dataset is already online** at https://mowrissm-rgb.github.io/cns-drug-target-library/
and the repository is public. The letter below says so plainly and offers to take
it down on request, which is the honest position and the one most likely to be
met with a yes. If SIB do object, making the repository private again takes about
a minute and removes both the site and the files.

---

**Subject:** Consent to redistribute derived SwissTargetPrediction results in an open academic dataset

Dear SwissTargetPrediction team,

I am [NAME], [POSITION] at [INSTITUTION]. We have used SwissTargetPrediction to
predict protein targets for 76 centrally acting drugs, in two sets of 44 and 32,
as part of a study of target overlap across CNS drug classes, and we are
preparing the results for publication.

Alongside the paper we have released the derived dataset openly for academic use,
as a static website, with a Zenodo deposit and a DOI to follow. It is online now at
https://mowrissm-rgb.github.io/cns-drug-target-library/ and I am writing to ask
whether you consent to it remaining there. If you would rather it did not, tell me
and I will take it down the same day; I would rather ask you after the fact than
not ask at all.

The dataset contains, for each compound, the predicted target gene symbols and
their associated probabilities above a threshold of 0.5 — 965 records across 76
compounds — merged with annotation from ChEMBL, UniProt and STRING, together with
our own clustering and network analysis.

Your terms of use appear to point in two directions for this case. The Licensed
Materials are offered under CC BY 4.0, which would permit redistribution with
attribution. The same terms, however, define Permitted Use as private study and
internal research, ask that the content not be used to provide similar or
identical services, and require prior written consent for Content to be
distributed for publication.

Specifically, I am asking for your written consent to:

1. include the predicted target identities and probabilities for these compounds
   in a publicly downloadable dataset released under an open licence; and
2. present those predictions through a searchable web page intended for academic
   use, which would link back to SwissTargetPrediction throughout.

To be clear about scale and intent: this covers only the 76 compounds in the
study, it is a small and fixed extract rather than any attempt to mirror or
reconstruct your resource, and it is not a competing service — the page offers no
prediction capability of its own and cannot accept new compounds. Every page and
the dataset metadata would credit SwissTargetPrediction as the source and cite
Daina, Michielin & Zoete, Nucleic Acids Research 2019;47(W1):W357–W364.

If a more restricted form would be acceptable — for example omitting the
probability values, or releasing the dataset without the web interface — I would
be glad to work to whatever arrangement suits you. And if the answer is no, say
so and it comes down.

Thank you for the tool, which has been central to this work.

With best wishes,

[NAME]
[INSTITUTION]
