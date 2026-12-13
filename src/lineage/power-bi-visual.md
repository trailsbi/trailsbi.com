---
layout: layouts/lineage-view.njk
permalink: /lineage/power-bi-visual/
title: "The TrailsBI visual: lineage and model health inside Power BI"
heading: "The TrailsBI visual"
description: "The TrailsBI custom visual shows the Lineage, Model, Reports, Health and AI Readiness views inside a Power BI report, set up with one command."
lede: "The same views as the HTML page, inside a Power BI report. One command adds a hidden TrailsBI table to the model and a TrailsBI page with the visual already on it."
updated: 2026-11-16
extraCss: [pages.css]
tags: lineageView
order: 7
breadcrumbs:
  - { name: Lineage, url: /lineage/ }
figure:
  img: /img/hero-lineage.jpg
  alt: "The TrailsBI Lineage view, which the visual shows inside a Power BI report"
  width: 2000
  height: 697
  caption: "The Lineage view. The visual shows this and the other views inside a Power BI report page."
sample:
  href: /samples/live/cma.html
  name: "Competitive Marketing Analysis"
  view: "Lineage"
answers:
  - { title: "Where is this measure used?", url: "/power-bi-where-used/" }
  - { title: "Inherited a Power BI model?", url: "/inherited-power-bi-model/" }
related:
  - { title: "The Lineage view", url: "/lineage/graph/" }
  - { title: "The Workspace view", url: "/lineage/workspace/" }
  - { title: "The Model view", url: "/lineage/model/" }
  - { title: "The Reports view", url: "/lineage/reports/" }
  - { title: "The Health view", url: "/lineage/health/" }
---
{% from "macros/components.njk" import cmd with context %}
## Set it up

1. Close the project in Power BI Desktop, then run:
   {{ cmd("cmd-embed", 'trailsbi "D:\\Reports\\Sales" --embed') | safe }}
2. Open the project and refresh (Home, Refresh) so the new table loads.
3. Go to the TrailsBI page. It is hidden from report readers in view mode, and the visual on it is already set up.

Run `--embed` again whenever the model or report changes, then refresh. It replaces the table, keeps the TrailsBI page as you left it, and brings the visual up to date. TrailsBI leaves its own table, page and visual out of the analysis.

## Get the visual

The page needs a report saved in the PBIR format, the default for Power BI projects since 2025. For an older report, download `TrailsBI.pbiviz` from the [latest release]({{ site.visualRepo }}/releases/latest), import it from the Visualizations pane, add it to a page, and drag the hidden TrailsBI Chunk column onto it.

[Get the TrailsBI visual on Microsoft Marketplace]({{ site.marketplace }})

## Before you embed

The TrailsBI table holds the model's names, DAX and data source addresses, and what someone typed into the project, such as a password. Anyone who can open the report can read them in the visual. Run `trailsbi scan` first to look for passwords, and embed it only where that is allowed. In the Power BI service, a visual that isn't from AppSource needs the tenant setting that allows visuals created with the Power BI SDK, unless your admin adds it as an organizational visual.
