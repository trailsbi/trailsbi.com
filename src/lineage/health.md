---
layout: layouts/lineage-view.njk
permalink: /lineage/health/
title: "Health view: Best Practice Analyzer for Power BI projects, no setup"
heading: "Health"
description: "TrailsBI's Health view runs Microsoft's Best Practice Analyzer rules on Power BI project files, plus checks for fields reports don't use and missing fields."
lede: "Microsoft's Best Practice Analyzer rules, run straight from the project files, with lineage checks on top: fields nothing in your reports uses, missing fields, broken references."
updated: 2026-11-16
extraCss: [pages.css]
tags: lineageView
order: 5
breadcrumbs:
  - { name: Docs, url: /docs/ }
figure:
  img: /img/ss-health.jpg
  alt: "TrailsBI Health view on Microsoft's Store Sales sample"
  width: 1600
  height: 900
  caption: "The Health view on Microsoft's Store Sales sample."
sample:
  href: /samples/live/ss.html
  name: "Store Sales"
  view: "Health"
answers:
  - { title: "Which columns and measures can I safely remove?", url: "/find-unused-columns-measures-power-bi/" }
  - { title: "What breaks if I rename or delete this field?", url: "/power-bi-impact-analysis-rename-delete/" }
  - { title: "Inherited a Power BI model?", url: "/inherited-power-bi-model/" }
related:
  - { title: "The Lineage view", url: "/lineage/graph/" }
  - { title: "The Workspace view", url: "/lineage/workspace/" }
  - { title: "The Model view", url: "/lineage/model/" }
  - { title: "The Reports view", url: "/lineage/reports/" }
  - { title: "The TrailsBI visual in Power BI", url: "/lineage/power-bi-visual/" }
---
## What it shows

- Microsoft's Best Practice Analyzer rules (71 in TrailsBI 1.6), evaluated on the TMDL files with no Tabular Editor install and no connection to the model.
- Lineage checks the rules can't do on their own: columns, measures, tables and calculation groups not referenced in the reports, fields missing from the model, and measures defined in reports rather than the model.
- Each finding lists the tables, columns and measures it is about. Select one to see it in the Lineage view.

## How findings are grouped

Findings are grouped by category and severity, so you can work through the important ones first. Measures count toward their home table, so a measures table is never suggested for deletion.
