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
  img: /samples/img/cma-ai.jpg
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

{% if docs.rules.length %}## How to fix a finding

Point at a rule and select the wrench, **How to fix it**. To keep the icons in view, turn off **Show actions on hover only** under **View options**. The wrench opens that rule's page: what it checks, why it matters, an example, the steps to fix it and when to leave it. [See all the rules](/rules/#ai-readiness-rules).

## By rule or by item

**By rule** lists each rule with what breaks it. **By item** turns that round: each semantic model, its tables, and the columns and measures in them, with the rules that each one breaks. Use it to fix a model one table at a time.

The search box looks in both, for rules, models, tables, columns and measures.
{% endif %}
