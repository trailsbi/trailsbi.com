---
layout: layouts/article.njk
permalink: /find-unused-columns-measures-power-bi/
ogImage: /img/og/unused-columns.jpg
title: "Find Power BI columns and measures no report uses"
question: Which columns and measures can I safely remove?
description: Find the columns, measures and tables that no visual, filter or used measure depends on, across every report on a Power BI semantic model.
lede: How to find the columns, measures and tables that nothing in your reports depends on, across every report built on a semantic model, so you can clean up the model without breaking a visual.
updated: 2026-11-16
appliesTo: Applies to TrailsBI 1.9 and Power BI projects (PBIP)
jsonld: article
extraCss: [pages.css]
tags: problem
persona: Inheritor or shared-model developer
breadcrumbs:
  - { name: Problems, url: /problems/ }
figure:
  img: /img/ss-health.jpg
  alt: "TrailsBI Health view on Microsoft's Store Sales sample, listing findings by category with the columns and measures each one is about"
  width: 1600
  height: 900
  caption: The Health view on Microsoft's Store Sales sample. Columns, measures and tables that nothing in the reports depends on are listed under Maintenance.
limits:
  - "Reports that aren't saved as Power BI projects in the folders you give it. A field used only by a report TrailsBI can't see will look unreferenced."
  - Excel workbooks, paginated reports, Analyze in Excel and anything else that queries the model directly.
  - "Usage: it tells you what references a field, not whether anyone looks at it."
  - It lists what to remove. It doesn't change your model.
faq:
  - q: Does removing these columns improve report performance?
    a: Not necessarily. The engine stores columns compressed and only reads the ones a query asks for, so removing a column nobody uses mostly shrinks the model and makes it easier to understand. Practitioners have reported large size cuts with no change in refresh time. The safer reason to clean up is clarity, a smaller model and fewer surprises.
  - q: What about columns used only in relationships?
    a: TrailsBI lists relationship keys with a note, because nothing on a page uses them directly. Keep them if the relationship filters a table your reports use.
  - q: A measure is only used by another measure. Is it listed?
    a: No. TrailsBI follows DAX dependencies to the visuals, so a measure that feeds a used measure counts as used.
  - q: What about report-level measures in thin reports?
    a: They are tracked too. A report measure no visual uses is listed, and the Health view also suggests moving report measures into the model so other reports can use them.
sources:
  - { text: "Fabric Ideas: Identify unused tables/columns (211 votes, November 2026)", url: "https://community.fabric.microsoft.com/idea/fbc_ideas/identify-unused-tables-columns/4451260" }
  - { text: "Fabric Community: Identifying unused columns from a semantic model", url: "https://community.fabric.microsoft.com/discussions/power-bi-web-app/identifying-unused-columns-from-a-semantic-model/4619655" }
  - { text: "r/MicrosoftFabric: Semantic model size cut 85%, no change in refresh", url: "https://www.reddit.com/r/MicrosoftFabric/comments/1ko5ivh/semantic_model_size_cut_85_no_change_in_refresh/" }
related:
  - { title: "Where is this measure used?", url: "/power-bi-where-used/" }
  - { title: "What breaks if I rename or delete a field?", url: "/power-bi-impact-analysis-rename-delete/" }
  - { title: "The Health view", url: "/lineage/health/" }
  - { title: "TrailsBI and Measure Killer", url: "/alternatives/measure-killer/" }
---
{% from "macros/components.njk" import cmd with context %}
## Why it's hard to tell in Power BI

Power BI Desktop can tell you which fields one report uses, but a shared semantic model usually has many reports, often built by different people in different workspaces. Nothing built in lists the columns and measures that none of them use, so cleanup turns into opening every report, or guessing.

{% quote "reddit-r1" %}

A Microsoft idea asking for a way to find the tables and columns nothing uses had 211 votes in November 2026.<sup><a href="#r1">1</a></sup> A related forum question asks the same thing for the reports on one model, so its author would not have to open each report in turn.<sup><a href="#r2">2</a></sup>

## How to find them with TrailsBI

TrailsBI reads the model and every report you give it, then marks every column, measure and table that a visual, a filter, or a measure used by one of those depends on. What's left is listed in the Health view under Maintenance: columns, measures, tables and calculation groups not referenced in the reports you gave it.

1. Put the semantic model and the reports that use it in one folder, or point TrailsBI at several workspace folders.
2. Run TrailsBI on the folder:
   {{ cmd("cmd-unused", 'trailsbi lineage "D:\\Git\\Sales workspace" --model "Sales" --with-reports') | safe }}
3. Open the Health view. Each finding lists the fields it is about; select one to see it in the Lineage view and confirm nothing depends on it.

Calculated columns are marked, so you can see which ones cost refresh time, and relationship keys carry a note so you don't remove a key a relationship still needs.
