# StatPlanLab 0.1.0 — User guide

Version 0.1.0; experimental, uncertified prototype.

## Getting started
Run `scripts/Visor_Local_StatPlanLab.R` in RStudio. Select language and analysis objective in the local browser. Enter parameters, review assumptions and export results when applicable.

## Planning
For mean or proportion estimation, specify population, confidence, precision, variability, design effect and expected response as applicable. For power, specify hypothesis, effect, alpha, design and target size or power. Check whether sample size refers to each group or the total.

## Sampling and results
Use a frame with identifiable units. Review duplicates, missing values and eligibility before selection. Retain the seed and audit report. Check sample-frame correspondence after XLSX export.

## Limitations
Calculations do not replace design justification. The candidate notes exclude exact binomial power, Welch, cluster variance and generative AI. Systematic variance is unavailable for a single start. See Methods_EN.md.

## Portable execution
Extract the complete ZIP and source scripts/Visor_Local_StatPlanLab.R in RStudio. Requires Node.js 20 or newer. Do not open index.html through file:// because JavaScript modules are used.
