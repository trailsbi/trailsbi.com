---
layout: layouts/article.njk
permalink: /power-bi-column-level-lineage/
ogImage: /img/og/column-lineage.jpg
title: "Column-level lineage in Power BI, from data source to visual"
question: How do I get column-level lineage in Power BI?
description: Trace any Power BI column or measure from its data source through tables and measures to every visual and page, offline, with no admin rights or Purview setup.
lede: How to trace a column or measure from its data source, through the tables and measures that use it, to every visual and page, without admin rights, a catalog or the Power BI service.
updated: 2026-11-16
appliesTo: Applies to TrailsBI 1.9 and Power BI projects (PBIP)
jsonld: article
extraCss: [pages.css]
tags: problem
persona: BI lead or consultant
breadcrumbs:
  - { name: Problems, url: /problems/ }
figure:
  img: /img/hero-lineage.jpg
  alt: "TrailsBI Lineage view of Microsoft's Competitive Marketing Analysis sample with Units YoY Change selected: its source, tables, columns and measures on the left, and the visuals and pages that use it on the right"
  width: 2000
  height: 697
  callouts:
    - { x: 8, y: 33, text: "The data source, then the tables, columns and measures the measure reads." }
    - { x: 68, y: 44, text: "The selected measure." }
    - { x: 85, y: 61, text: "The visuals and pages that use it." }
  caption: The Lineage view on Microsoft's Competitive Marketing Analysis sample.
limits:
  - Lineage starts at the sources the Power Query (M) code names. It doesn't follow dataflows, pipelines or the warehouse behind them.
  - Reports that aren't saved as Power BI projects in the folders you give it.
  - It reads metadata. It doesn't scan your tenant or the Power BI service.
faq:
  - q: Do I need Purview or tenant admin rights?
    a: No. TrailsBI reads the project files on your machine. It needs no tenant settings, no admin APIs and no catalog.
  - q: Does it work across workspaces?
    a: Yes, if you give it each workspace's folder. Reports are joined to the models they connect to, wherever those live.
  - q: Can I share the lineage with people who don't have Power BI?
    a: Yes. The output is one HTML file that opens in any browser, offline. You can also export the relationship diagram as PNG or SVG.
sources:
  - { text: "Microsoft Learn: Data lineage in Power BI", url: "https://learn.microsoft.com/en-us/power-bi/collaborate-share/service-data-lineage" }
  - { text: "Microsoft Learn: Lineage from Power BI in Microsoft Purview", url: "https://learn.microsoft.com/en-us/purview/data-map-lineage-power-bi" }
  - { text: "Microsoft Learn: Semantic model impact analysis", url: "https://learn.microsoft.com/en-us/power-bi/collaborate-share/service-dataset-impact-analysis" }
related:
  - { title: "Where is this measure used?", url: "/power-bi-where-used/" }
  - { title: "The Lineage view", url: "/lineage/graph/" }
  - { title: "The Workspace view", url: "/lineage/workspace/" }
  - { title: "Power BI lineage view vs field-level lineage", url: "/compare/power-bi-lineage-view/" }
---
{% from "macros/components.njk" import cmd with context %}
## What Power BI and Purview show

The lineage view in the Power BI service shows items: data sources, semantic models, reports and dashboards, and the lines between them. It doesn't go down to tables, columns or visuals.<sup><a href="#r1">1</a></sup>

{% quote "fabric-3755459" %}

Microsoft Purview can capture column-level lineage inside Power BI semantic models only when the source is Azure SQL Database, and its scan needs a Power BI admin to set up. Microsoft also says those Purview capabilities are in maintenance mode through 12 November 2027.<sup><a href="#r2">2</a></sup>

{% quote "fabric-4393787" %}

## How to get it with TrailsBI

TrailsBI reads the Power Query, DAX and report files in a Power BI project and builds the lineage from them: data source, query, table, column, measure, visual and page.

1. Save the model and its reports as Power BI projects, or use the Git folders your workspaces sync to.
2. Run TrailsBI on the folder:
   {{ cmd("cmd-lineage", 'trailsbi lineage "D:\\Git\\Sales workspace"') | safe }}
3. In the Lineage view, select any column or measure. What it depends on is shown before it, everything built on it after it. Switch to Graph to see the whole model as one network.

Point at a DAX or Power Query function in any code block to see what it does, with a link to Microsoft Learn.
