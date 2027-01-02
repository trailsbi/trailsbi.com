---
layout: layouts/lineage-view.njk
permalink: /lineage/graph/
card: { img: /samples/img/cma-lineage.jpg, width: 1600, height: 900, alt: "TrailsBI Lineage compact view showing the whole model on one screen, from data sources to visuals and pages, on Microsoft's Competitive Marketing Analysis sample" }
title: "Lineage view: follow any Power BI field from source to visual"
heading: "Lineage"
description: "The TrailsBI Lineage view follows any Power BI column or measure from its data source to every visual and page that uses it, as a map or a graph."
lede: "Pick any column or measure and see everything it depends on, back to the data source, and everything built on it, down to the visuals and pages."
updated: 2026-11-16
extraCss: [pages.css]
tags: lineageView
order: 2
breadcrumbs:
  - { name: Docs, url: /docs/ }
figure:
  img: /samples/img/lin-lineage.jpg
  alt: "TrailsBI Lineage view with Units Previous Year selected on Microsoft's Competitive Marketing Analysis sample"
  width: 1600
  height: 900
  caption: "The Lineage view on Microsoft's Competitive Marketing Analysis sample."
sample:
  href: /samples/live/cma.html
  name: "Competitive Marketing Analysis"
  view: "Lineage"
answers:
  - { title: "Where is this measure used?", url: "/power-bi-where-used/" }
  - { title: "How do I get column-level lineage?", url: "/power-bi-column-level-lineage/" }
  - { title: "What breaks if I rename or delete this field?", url: "/power-bi-impact-analysis-rename-delete/" }
related:
  - { title: "The Workspace view", url: "/lineage/workspace/" }
  - { title: "The Model view", url: "/lineage/model/" }
  - { title: "The Reports view", url: "/lineage/reports/" }
  - { title: "The Health view", url: "/lineage/health/" }
  - { title: "The TrailsBI visual in Power BI", url: "/lineage/power-bi-visual/" }
---
## What it shows

- Data sources, Power Query queries, tables, columns and measures, through to visuals and pages.
- Select any card: what it depends on is highlighted on one side, everything built on it on the other.
- Compact cards for the whole picture, detailed cards with usage counts when you need them.
- Measures added in live-connected reports are tracked and shown apart from the model's own.
- Point at any DAX or Power Query function in the code for its syntax, a short description and a link to Microsoft Learn.

## Map and Graph

The Map shows the lineage in columns, from sources on the left to pages on the right. Graph shows the same items and links as one network, with the sources in the middle and pages and visuals on the outside. Both use the same filters, search and selection, so an item selected in one stays selected in the other.

In a workspace with many reports, the pages go on several circles so the graph stays compact.

## Filters and search

Type filters hide whole kinds of item: parameters, queries, sources, tables, columns, measures, visuals and pages. Search finds any name across the whole project.
