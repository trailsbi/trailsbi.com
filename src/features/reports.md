---
layout: layouts/feature.njk
permalink: /features/reports/
title: "Reports view: what each Power BI page and visual uses"
heading: "Reports"
description: "The TrailsBI Reports view draws each Power BI report page, lists the fields every visual uses by role, and flags fields the model no longer has."
lede: "Every page drawn as a canvas preview, with the fields each visual uses, the filters at every level, and the fields the model no longer has."
updated: 2026-11-16
extraCss: [pages.css]
tags: feature
order: 4
breadcrumbs:
  - { name: Docs, url: /docs/ }
figure:
  img: /img/rs-reports.jpg
  alt: "TrailsBI Reports view on Microsoft's Regional Sales sample"
  width: 1600
  height: 900
  caption: "The Reports view on Microsoft's Regional Sales sample."
sample:
  href: /samples/live/rs.html
  name: "Regional Sales"
  view: "Reports"
answers:
  - { title: "What breaks if I rename or delete this field?", url: "/power-bi-impact-analysis-rename-delete/" }
  - { title: "Where is this measure used?", url: "/power-bi-where-used/" }
related:
  - { title: "The Lineage view", url: "/features/lineage/" }
  - { title: "The Workspace view", url: "/features/workspace/" }
  - { title: "The Model view", url: "/features/model/" }
  - { title: "The Health view", url: "/features/health/" }
  - { title: "The TrailsBI visual in Power BI", url: "/features/power-bi-visual/" }
---
## What it shows

- Each page as a canvas preview, with page, report and visual-level filters.
- Each visual's fields by role: values, axis, legend, sort, filters and formatting.
- Measures defined in the report itself (thin reports), shown apart from the model's measures.

## Missing fields

Fields a visual or filter uses but the model no longer has are flagged on the visual and listed in the Health view, so you find them before your users see "Something's wrong with one or more fields".
