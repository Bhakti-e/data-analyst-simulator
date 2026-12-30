# AVIGHNA Data Analyst Simulator

Practice data analysis in a virtual workplace, from investigating a dataset to reporting your findings.

[Open the simulator](https://bhakti-e.github.io/data-analyst-simulator/)

## Copyright and licensing

**Copyright © 2026 Bhakti Parulekar. All Rights Reserved.**

AVIGHNA’s original materials are proprietary. Access to the hosted product does not grant permission to copy, redistribute, rebrand, or sell those materials. See the repository’s [copyright notice](LICENSE) for the scope and exceptions.

Third-party components retain their respective licenses and notices.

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
- trust and hygiene: local links, the privacy page and basic accessibility hooks

Layout, scrolling and focus behaviour are not covered by these tests. Check them in a browser.
