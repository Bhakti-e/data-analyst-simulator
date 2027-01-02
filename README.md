# AVIGHNA Data Analyst Simulator

Practice data analysis in a virtual workplace, from investigating a dataset to reporting your findings.

[Open the simulator](https://bhakti-e.github.io/data-analyst-simulator/)

## Copyright and licensing

**Copyright © 2026 Bhakti Parulekar. All Rights Reserved.**

AVIGHNA’s original materials are proprietary. Access to the hosted product does not grant permission to copy, redistribute, rebrand, or sell those materials. See the repository’s [copyright notice](LICENSE) for the scope and exceptions.

Third-party components retain their respective licenses and notices.

## What is where

- `index.html`: a single Start Your Job entry. The existing 20-day skills library remains available inside the simulated workstation browser.
- `app/office.js`: opens the walkable 3D office from the landing page. It loads `office-engine.js` (Three.js and the walking controls) and the `avighna-*.js` room files only when someone walks in.
- `classic.html?workplace=1` and the root tools: the interactive workplace with its 3D office, virtual desktop, Mail, deadlines and conference room. The optional reference library shares the same tools.
- `workplace-context.js` handles shift-scoped retrospective notes and local deterministic questions; `avighna-conference-tv.js` draws the laptop, audience interaction and board. No AI service or microphone integration is included. Role-aware AI can later consume the meeting questions and responses while reusing these UI controls.

It is a static site with no build step. All links are relative, so it works from a subfolder such as GitHub Pages.

## How the Day 1 handoff is checked

The email to Vikram is approved when four facts hold: the SQL count is verified, the right option is chosen under "What should happen next?", the same count is written in the email, and the text is at least 8 words without filler. The wording itself is not graded. After those checks pass, you compare your email with a checklist and a model email, then finish the self-review to send it.

## Running the tests

With Node 26 installed, run this from the repository root. There is nothing to install.

```sh
node --test "tests/*.test.mjs"
```

The tests load the shipped scripts and check:

- the training ledger, including repeated rows and refund totals
- the Day 1 email handoff: each next-step option, the stated count, the length gate, the full list of unmet requirements, the self-review step and older saved reviews
- SQL tasks against changed data, including the Day 1 check against a hardcoded answer
- next-step guidance and run feedback
- self-reviewed notes and the messy-data project
- the training month: grading of every day against changed data, saving, importing and wording
- trust and hygiene: local links, the privacy page and basic accessibility hooks

Layout, scrolling and focus behaviour are not covered by these tests. Check them in a browser.
