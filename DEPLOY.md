# Deployment guide

How to put this library online for free, and when.

## The one constraint that shapes everything

On a free GitHub account **a Pages site can only be published from a public
repository**. GitHub's documentation states it plainly:

> If the account that owns the repository uses GitHub Free or GitHub Free for
> organizations, the repository must be public.

And a published site is public regardless:

> GitHub Pages sites are publicly available on the internet, even if the
> repository for the site is private.

Zenodo is the same:

> Zenodo can only access public repositories, so make sure the repository you
> want to archive is public.
> — GitHub documentation on referencing and citing content

So there is no "live but hidden" option on a free plan. That suits the plan: the
repository stays **private** while the paper is under review, and goes public on
release day, when the site and the DOI appear together.

Private repositories themselves are free and unlimited. Only Pages and Zenodo
need public.

---

## Phase 1 — now: private repository

Nothing becomes visible to anyone in this phase.

You are already authenticated as `mowrissm-rgb`. From the project folder:

```
cd "C:/Users/Mowris/Downloads/cns-target-library"
gh repo create cns-drug-target-library --private --source=. --remote=origin --push
```

That creates the repository, sets the remote and pushes both commits. Check it:

```
gh repo view --web
```

If you would rather not use the command line, create an empty **private**
repository on github.com, then:

```
git remote add origin https://github.com/mowrissm-rgb/cns-drug-target-library.git
git push -u origin main
```

**Do not enable Pages yet.** Enabling it would make the site public.

### Working on it while private

```
git add -A
git commit -m "describe the change"
git push
```

---

## Phase 2 — release day

Do these in order. Step 1 is a gate, not a formality.

### 1. Clear the release checklist

Open [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md) and confirm every blocker is
resolved — in particular the written consent from SIB for
SwissTargetPrediction. **Once the repository is public, the data is published.**
Making it private again does not undo that: it may already be cloned, cached or
indexed.

### 2. Fill in the placeholders

Search the repository for `[` and replace:

- `LICENSE` — `[COPYRIGHT HOLDER]`
- `CITATION.cff` — `[GIVEN NAME]`, `[FAMILY NAME]`, `[INSTITUTION]`, and your ORCID
- `docs/permission-request.md` — already sent, so this is just for the record

### 3. Make the repository public

```
gh repo edit --visibility public --accept-visibility-change-consequences
```

### 4. Turn on Pages

```
gh api -X POST repos/mowrissm-rgb/cns-drug-target-library/pages \
  -f "source[branch]=main" -f "source[path]=/"
```

Or in the browser: **Settings → Pages → Source: Deploy from a branch → main → /
(root) → Save.**

Your site appears at:

```
https://mowrissm-rgb.github.io/cns-drug-target-library/
```

Allow up to 10 minutes for the first publish. GitHub's docs: "It can take up to
10 minutes for changes to your site to publish after you push the changes."

### 5. Check the live site

Open it and confirm: the counts load in the header, search returns results,
clicking a compound opens the detail panel, and the download buttons work. If
the page loads but stays empty, the `data/` folder did not get pushed — check
with `git ls-files data/`.

### 6. Get the DOI from Zenodo

1. Sign in at [zenodo.org](https://zenodo.org) with your GitHub account
2. Go to the GitHub settings page in your Zenodo profile
3. Find `cns-drug-target-library` and switch it **On**
   (it only appears once the repository is public)
4. Back on GitHub, create a release — this is what triggers Zenodo:

```
gh release create v1.0.0 --title "CNS Drug-Target Library v1.0.0" \
  --notes "First public release: 44 compounds, 75 shared targets, 540 drug-target associations at p >= 0.5."
```

GitHub's documentation: "Zenodo archives your repository and issues a new DOI
each time you create a new GitHub release." Pushing a tag on its own does not
trigger it — it must be a release.

5. The DOI appears on your Zenodo record within a few minutes

*Unverified:* Zenodo is widely described as also issuing a "concept DOI" that
always resolves to the latest version, alongside a per-version DOI. I could not
confirm this from Zenodo's own documentation — their GitHub help pages returned
404 while this guide was written. Check on the day, and if both exist, cite the
concept DOI so the citation stays valid across versions.

### 7. Add the DOI everywhere

- `CITATION.cff` — uncomment the `doi:` line and fill it in
- `README.md` — add the badge at the top:

```
[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.XXXXXXX.svg)](https://doi.org/10.5281/zenodo.XXXXXXX)
```

- The paper — cite the DOI so readers can find the data
- `index.html` About tab — replace "Citation details will be added on release"
  in `assets/app.js` (search for `How to cite`)

Then commit and push.

---

## Phase 3 — adding a further study later

CNS set II is already in, as v2.0.0. A third set follows the same three steps:

```
# 1. put that study's CSVs in source/CNS-III/
# 2. add it to the STUDIES list in scripts/build_data.py
python scripts/build_data.py
git add -A
git commit -m "Add CNS set III"
git push
gh release create v3.0.0 --title "v3.0.0 — adds CNS set III" --notes "..."
```

Nothing in `index.html`, `assets/app.js` or `streamlit_app.py` needs touching: all
three read the study list out of `data/meta.json`. The site updates within ten
minutes. The new release mints a new version DOI; the concept DOI, if there is
one, follows it automatically.

Remember that the SIB permission has to cover the added compounds too.

---

## The Streamlit app

`streamlit_app.py` is a second front end over the same `data/*.json`, so it shows
whatever the last build produced and cannot drift from the website.

**Locally** — `pip install -r requirements.txt`, then
`streamlit run streamlit_app.py`.

**On Streamlit Community Cloud** — share.streamlit.io, "New app", pick this
repository, main file `streamlit_app.py`. No secrets, no configuration. It installs
`requirements.txt` itself.

**Deploying it publishes the data.** A Community Cloud app is reachable by anyone
with its URL whether or not the source repository is private, so it is subject to
the same blockers as GitHub Pages. Keep it local until SIB reply.

**Reading the data from elsewhere** — set `DATA_URL` to the folder the JSON is
served from and the app fetches it over HTTP instead of from disk:

```
DATA_URL=https://<user>.github.io/<repo>/data streamlit run streamlit_app.py
```

That also lets other platforms — notebooks, R, Observable, a BI tool — read the
published files directly. [DATA.md](DATA.md) documents every field.

---

## Optional: your own domain

If you have a domain, add a `CNAME` file containing just the hostname, then
point a CNAME record at `mowrissm-rgb.github.io`. Free, and it survives a change
of username.

---

## If something goes wrong

**Site shows 404** — Pages can take ten minutes on first publish. Check
Settings → Pages shows a green "Your site is live".

**Page loads but no data** — the `data/` folder is missing from the push. Run
`git ls-files data/` and confirm seven `.json` files.

**Site is stale after a push** — Pages caches. Hard-refresh with Ctrl+F5, and
check the Actions tab for a failed deployment.

**Zenodo does not list the repository** — it only lists public repositories, and
the list is cached; use the Sync button on Zenodo's GitHub page.

**You need to unpublish** — `gh api -X DELETE repos/OWNER/REPO/pages` removes
the site, and the repository can go private again. Neither undoes publication:
a Zenodo DOI is permanent by design and cannot be withdrawn.
