---
draft: true
layout: layouts/article.njk
permalink: /blog/find-report-level-measures-power-bi/
title: "Report-level measures: find the measures that live in your thin reports"
question: How do I find report-level measures in thin reports?
description: Measures created in a live-connected Power BI report live in that report, not in the semantic model, so model tools don't see them. How to list them all and move them into the model.
lede: A report connected live to a shared semantic model can add measures of its own. They live in that report only, so Tabular Editor, DAX Studio and other reports never see them. Here is how to find every one and move the useful ones into the model.
date: 2026-12-03
published: 2026-12-03
updated: 2026-12-03
jsonld: post
extraCss: [pages.css]
tags: post
breadcrumbs:
  - { name: Articles, url: /blog/ }
sources:
  - { text: "Microsoft Learn: Connect to semantic models in Power BI", url: "https://learn.microsoft.com/en-us/power-bi/connect-data/desktop-report-lifecycle-datasets" }
  - { text: "Fabric Community: How to find all used measures within Power BI report on DirectLake?", url: "https://community.fabric.microsoft.com/discussions/power-bi-designer/ho-to-find-all-used-measures-within-power-bi-report-on-directlake/4892941" }
  - { text: "Fabric Community: Local measures on report with shared dataset", url: "https://community.fabric.microsoft.com/discussions/power-bi-designer/local-meaures-on-report-with-shared-dataset/1279972" }
  - { text: "Microsoft Learn: Power BI Desktop project report folder", url: "https://learn.microsoft.com/en-us/power-bi/developer/projects/projects-report" }
related:
  - { title: "Where is this measure used?", url: "/power-bi-where-used/" }
  - { title: "Document a Power BI model", url: "/document-power-bi-model/" }
  - { title: "The Health view", url: "/features/health/" }
---
A thin report is a report connected live to a shared semantic model. You can't change the model from it, but you can add report measures: Microsoft lists them among the few things a live-connected report can create.<sup><a href="#r1">1</a></sup> It's a quick way to try an idea. Months later, nobody remembers which reports have their own measures.

## Why they are hard to find

Report measures belong to the report, not to the semantic model. Open the model in Tabular Editor or query it in DAX Studio and they aren't there. One developer tested measures in a report on a DirectLake model, wanted to move them into the model, and asked how to find them. The accepted answer:<sup><a href="#r2">2</a></sup>

{% quote "fabric-4892941-ans" %}

The question itself is older than that. In 2020 someone asked about the same thing on a shared dataset:<sup><a href="#r3">3</a></sup>

{% quote "fabric-1279972-op" %}

So report measures pile up unnoticed. Other reports can't use them, two reports can hold two different versions of the same number, and anything that reads the semantic model, such as Excel or Copilot, doesn't see them at all.

## Where they live in a Power BI project

Save the report as a Power BI project and its report measures are stored as text. In the PBIR format they are in the report's `reportExtensions.json` file, which Microsoft describes as holding report extensions such as report level measures.<sup><a href="#r4">4</a></sup> A project in the older report format keeps them inside its `report.json` instead. Either way they are readable by tools, not just by opening every report.

## List them with TrailsBI

TrailsBI reads those files for every report you give it, next to the semantic model they connect to:

1. Save the reports and their model as Power BI projects, or use the Git folders your workspaces sync to.
2. Run TrailsBI on the folder: `trailsbi "D:\Git\Sales workspace"`
3. In **Lineage**, report measures show apart from the model's own measures. Each one says which report it is defined in, shows its DAX, and shows which visuals use it.
4. In **Health**, **Keep measures in the model** lists every report measure with the report it lives in. In a workspace folder, **The same report measure in several reports** finds copies of a measure with the same name in more than one report.
5. **AI Readiness** flags them too, under **Measures defined only in reports**, because Copilot works from the semantic model.

## Move the useful ones into the model

For each report measure you want to keep, copy its DAX into the semantic model, publish the model, and remove the copy from the report. Run TrailsBI again to check that the report's visuals now use the model's measure and that nothing points at a name that no longer exists. To see everything else a measure touches before you move it, see [Where is this measure used?](/power-bi-where-used/)

TrailsBI only sees the reports in the folders you give it, saved as Power BI projects.
