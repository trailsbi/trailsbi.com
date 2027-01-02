---
layout: layouts/lineage-view.njk
permalink: /lineage/model/
title: "Model view: every table, column, measure and relationship"
heading: "Model"
description: "The TrailsBI Model view lists every table, column, measure and relationship in a Power BI model, with the DAX and Power Query and a relationship diagram."
lede: "A searchable list of the whole semantic model, with the DAX and Power Query one click away, and a relationship diagram laid out for you."
updated: 2026-11-16
extraCss: [pages.css]
tags: lineageView
order: 3
breadcrumbs:
  - { name: Docs, url: /docs/ }
figure:
  img: /samples/img/ra-diagram.jpg
  alt: "TrailsBI Model view relationship diagram on Microsoft's Retail Analysis sample"
  width: 1600
  height: 900
  caption: "The relationship diagram on Microsoft's Retail Analysis sample."
sample:
  href: /samples/live/ra.html
  name: "Retail Analysis"
  view: "Model"
answers:
  - { title: "How do I document a Power BI model?", url: "/document-power-bi-model/" }
  - { title: "Inherited a Power BI model?", url: "/inherited-power-bi-model/" }
related:
  - { title: "The Lineage view", url: "/lineage/graph/" }
  - { title: "The Workspace view", url: "/lineage/workspace/" }
  - { title: "The Reports view", url: "/lineage/reports/" }
  - { title: "The Health view", url: "/lineage/health/" }
  - { title: "The TrailsBI visual in Power BI", url: "/lineage/power-bi-visual/" }
---
## What it shows

- Every table, column, measure, calculation group, hierarchy, partition, parameter and relationship in the model.
- The DAX or Power Query (M) of each item, with function help when you point at a function.
- Calculated columns and tables marked apart from data columns.
- Tables sorted by most Power Query steps, columns, calculated columns or measures, to find the heavy ones first.

## Relationship diagram

The diagram is laid out for you, with cardinality and filter direction on every line. Export it as PNG or SVG, with table and column names hidden when you want to share the shape of a model without its names.
