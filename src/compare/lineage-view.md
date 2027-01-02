---
layout: layouts/article.njk
permalink: /compare/power-bi-lineage-view/
title: "Power BI lineage view and impact analysis vs field-level lineage"
question: Power BI lineage view vs field-level lineage
description: What Power BI's lineage view and impact analysis show and don't, and how field-level lineage reaches columns, measures and visuals.
lede: Power BI's built-in lineage view and impact analysis answer item-level questions well. Questions about a particular column or measure need field-level lineage. Here is what each one shows.
updated: 2026-11-16
appliesTo: Checked on 16 November 2026
jsonld: article
extraCss: [pages.css]
tags: compare
breadcrumbs: []
faq:
  - q: Does Power BI have column-level lineage?
    a: Not in the lineage view, which works with items such as semantic models, reports and dashboards. Microsoft Purview can show column-level lineage inside Power BI semantic models only when the source is Azure SQL Database.
  - q: Why can't I open lineage view?
    a: Microsoft says you need a Power BI Pro licence and an Admin, Member or Contributor role in the workspace. Users with the Viewer role can't switch to lineage view.
  - q: Should I use both?
    a: Yes. Use the service's lineage view and impact analysis for what is published and who uses it, and field-level lineage to see which visuals depend on a field before you change it.
sources:
  - { text: "Microsoft Learn: Data lineage in Power BI (updated 28 April 2026)", url: "https://learn.microsoft.com/en-us/power-bi/collaborate-share/service-data-lineage" }
  - { text: "Microsoft Learn: Semantic model impact analysis (updated 1 November 2025)", url: "https://learn.microsoft.com/en-us/power-bi/collaborate-share/service-dataset-impact-analysis" }
  - { text: "Microsoft Learn: Lineage from Power BI in Microsoft Purview", url: "https://learn.microsoft.com/en-us/purview/data-map-lineage-power-bi" }
related:
  - { title: "Column-level lineage from source to visual", url: "/power-bi-column-level-lineage/" }
  - { title: "Where is this measure used?", url: "/power-bi-where-used/" }
  - { title: "What breaks if I rename or delete a field?", url: "/power-bi-impact-analysis-rename-delete/" }
  - { title: "TrailsBI and Measure Killer", url: "/alternatives/measure-killer/" }
---
{% from "macros/components.njk" import compareTable with context %}
Lineage view shows the relationships between the items in a workspace and their external dependencies.<sup><a href="#r1">1</a></sup> Impact analysis, opened from a semantic model, shows how many workspaces, reports and dashboards might be affected by a change.<sup><a href="#r2">2</a></sup> TrailsBI reads the project files and follows each column and measure to the visuals that use it.

## Each is stronger at something

<div class="vs-boxes">
<section class="vs-box">

### Where Power BI's lineage view is stronger

- **It shows what is actually published,** live, in the service, with no files to export.
- **It covers every item type** in a workspace, including dataflows, dashboards and other Fabric items, not just semantic models and reports.
- **Impact analysis includes usage:** unique visitors and views on the affected items over the last 30 days.
- **It can notify contacts** of the affected items about a change.

</section>
<section class="vs-box vs-box--ours">

### Where TrailsBI helps

- **It goes below the item.** Columns, measures, visuals and pages, not just which reports use a model.
- **No permissions needed.** Impact analysis needs write permission on the model; lineage view needs a Pro licence and a Contributor role or above. TrailsBI reads files.<sup><a href="#r1">1</a></sup><sup><a href="#r2">2</a></sup>
- **Across workspaces.** Impact analysis can't analyse a semantic model shown in lineage but located in another workspace. TrailsBI joins reports to their models across all the workspace folders you give it.
- **Before you publish.** It checks the change in your project, so broken visuals are found before anyone opens a report.

</section>
</div>

{% quote "fabric-4298263" %}

## Side by side

{{ compareTable([
  { row: "Level of detail", trailsbi: "Data source, table, column, measure, visual, page", other: "Items: semantic models, reports, dashboards and other workspace items", src: "https://learn.microsoft.com/en-us/power-bi/collaborate-share/service-data-lineage", srcText: "Data lineage" },
  { row: "What a change affects", trailsbi: "The visuals and pages that use the field", other: "How many workspaces, reports and dashboards might be affected", src: "https://learn.microsoft.com/en-us/power-bi/collaborate-share/service-dataset-impact-analysis", srcText: "Impact analysis" },
  { row: "Permissions", trailsbi: "None, reads project files", other: "Pro licence and Admin, Member or Contributor role; write permission for impact analysis", src: "https://learn.microsoft.com/en-us/power-bi/collaborate-share/service-data-lineage", srcText: "Data lineage" },
  { row: "Models in other workspaces", trailsbi: "Joined, if you give it their folders", other: "Impact analysis has to be run from the model's own workspace", src: "https://learn.microsoft.com/en-us/power-bi/collaborate-share/service-dataset-impact-analysis", srcText: "Impact analysis" },
  { row: "Usage data", trailsbi: "None", other: "Views and unique visitors over 30 days", src: "https://learn.microsoft.com/en-us/power-bi/collaborate-share/service-dataset-impact-analysis", srcText: "Impact analysis" },
  { row: "What it reads", trailsbi: "Power BI project files (PBIP) on your machine", other: "What is published in the service", src: "https://learn.microsoft.com/en-us/power-bi/collaborate-share/service-data-lineage", srcText: "Data lineage" }
], "Power BI lineage view") }}
