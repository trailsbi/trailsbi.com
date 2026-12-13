---
layout: layouts/lineage-view.njk
permalink: /lineage/ai-readiness/
title: "AI Readiness view: how well Copilot will understand your model"
heading: "AI Readiness"
description: "The TrailsBI AI Readiness view checks a Power BI semantic model against the structural foundations Microsoft recommends for Copilot, with a score."
lede: "A structural readiness score for Copilot, from the foundations Microsoft recommends to naming and AI instructions, with the items each finding is about."
updated: 2026-11-16
extraCss: [pages.css]
tags: lineageView
order: 6
breadcrumbs:
  - { name: Docs, url: /docs/ }
figure:
  img: /img/cma-ai.jpg
  alt: "TrailsBI AI Readiness view on Microsoft's Competitive Marketing Analysis sample"
  width: 1600
  height: 900
  caption: "The AI Readiness view on Microsoft's Competitive Marketing Analysis sample."
sample:
  href: /samples/live/cma.html
  name: "Competitive Marketing Analysis"
  view: "AI Readiness"
answers:
  - { title: "Is my semantic model ready for Copilot?", url: "/power-bi-copilot-readiness-check/", draft: true }
  - { title: "What breaks if I rename or delete this field?", url: "/power-bi-impact-analysis-rename-delete/" }
related:
  - { title: "The Lineage view", url: "/lineage/graph/" }
  - { title: "The Workspace view", url: "/lineage/workspace/" }
  - { title: "The Model view", url: "/lineage/model/" }
  - { title: "The Reports view", url: "/lineage/reports/" }
  - { title: "The Health view", url: "/lineage/health/" }
  - { title: "The TrailsBI visual in Power BI", url: "/lineage/power-bi-visual/" }
---
## What it shows

- The foundations Copilot relies on: Q&A switched on, explicit measures, a star schema, a marked date table.
- Then naming and AI instructions, grouped so you can work through them in order.
- One score from 0 to 100% for structural readiness. It can't run Copilot, so test with real questions too.
