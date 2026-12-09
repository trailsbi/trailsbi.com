---
layout: layouts/article.njk
permalink: /blog/impact-analysis-which-visuals-break/
title: "Why Power BI impact analysis can't tell you which visuals will break"
question: Why impact analysis can't tell you which visuals will break
description: "Power BI impact analysis counts the reports a change might affect but cannot name the visuals. What it shows, what it misses, and how to check fields first."
lede: Power BI's impact analysis counts the reports and dashboards a change might affect. It can't tell you which visuals use the field you are about to rename. Here is why, and how to check before you publish.
date: 2026-11-16
published: 2026-11-16
updated: 2026-11-16
jsonld: post
extraCss: [pages.css]
tags: post
tool: lineage
breadcrumbs:
  - { name: Articles, url: /blog/ }
sources:
  - { text: "Microsoft Learn: Semantic model impact analysis", url: "https://learn.microsoft.com/en-us/power-bi/collaborate-share/service-dataset-impact-analysis" }
  - { text: "Microsoft Learn: Data lineage in Power BI", url: "https://learn.microsoft.com/en-us/power-bi/collaborate-share/service-data-lineage" }
  - { text: "Fabric Community: Changing name of a measure results in broken visuals in related reports", url: "https://community.fabric.microsoft.com/discussions/power-bi-web-app/changing-name-of-a-measure-results-in-broken-visuals-in-related-reports/1017199" }
  - { text: "Marc Lelijveld: Full impact analysis in Power BI", url: "https://data-marc.com/2024/10/17/full-impact-analysis-in-power-bi-export-and-analyze-in-excel/" }
related:
  - { title: "What breaks if I rename or delete a field?", url: "/power-bi-impact-analysis-rename-delete/" }
  - { title: "Power BI lineage view vs field-level lineage", url: "/compare/power-bi-lineage-view/" }
  - { title: "Where is this measure used?", url: "/power-bi-where-used/" }
---
Impact analysis is the closest thing Power BI has to a "what breaks if I change this" button. Open it from a semantic model and it tells you how many workspaces, reports and dashboards might be affected, and how many people viewed them in the last 30 days.<sup><a href="#r1">1</a></sup> That is useful for deciding who to warn. It is not enough for deciding whether a change is safe.

## What impact analysis actually shows

Microsoft's documentation is precise about it. Impact analysis shows counts of potentially affected items and their usage. You need write permission on the model to run it, and you can't run it on a semantic model that lineage view shows but that lives in another workspace: you have to go to the source workspace.<sup><a href="#r1">1</a></sup> The lineage view it builds on works with whole items, such as semantic models, reports and dashboards, not with tables, columns or visuals.<sup><a href="#r2">2</a></sup>

So for a model with forty reports on it, impact analysis answers "forty reports might be affected". It can't say that three visuals on two pages use the measure you are renaming and the other thirty-seven reports never touch it.

## Why that matters for renames

Reports refer to fields by name. Rename a measure, and every live-connected report that uses it asks for the old name and shows "Something's wrong with one or more fields". Microsoft's answer in a long-running forum thread is that this is by design:<sup><a href="#r3">3</a></sup>

{% quote "fabric-1017199-ms" %}

Without a field-level answer, teams fall back to opening reports one by one, exporting usage to Excel, or renaming and waiting for complaints. Marc Lelijveld describes the export-and-analyse route in detail, and calls the built-in view incomplete for this job.<sup><a href="#r4">4</a></sup>

## How to check fields before you publish

Field-level impact needs the report definitions, not just the item graph. Power BI projects (PBIP) store each report's visuals and the fields they use as files, so a tool can read them:

1. Save the model and its reports as Power BI projects, or use the Git folders your workspaces sync to.
2. Before the change, look up the field and list every visual and page that uses it.
3. Make the change, then check again for visuals that refer to a name the model no longer has.

That is what [TrailsBI does](/power-bi-impact-analysis-rename-delete/) with the Lineage view and the "Fields missing from the semantic model" check, offline and without write permission. Use it together with impact analysis: TrailsBI tells you which visuals change, impact analysis tells you who uses them.
