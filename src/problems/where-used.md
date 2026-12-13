---
layout: layouts/article.njk
permalink: /power-bi-where-used/
ogImage: /img/og/where-used.png
title: "Where is this measure used? Find every visual that uses a Power BI field"
question: Where is this measure used?
description: Find every visual, page and report that uses a Power BI column or measure, across all the reports on a semantic model, before you change or delete it.
lede: How to find every visual, page and report that uses a column or measure, across all the reports built on a semantic model, before you change or delete it.
updated: 2026-11-16
appliesTo: Applies to TrailsBI 1.9 and Power BI projects (PBIP)
jsonld: article
extraCss: [pages.css]
tags: problem
persona: Developer of a shared model
breadcrumbs:
  - { name: Problems, url: /problems/ }
figure:
  img: /img/ws-workspace.jpg
  alt: "TrailsBI Workspace view: the Competitive Marketing Analysis semantic model selected, with its two data sources and the three reports in two workspaces that use it"
  width: 1600
  height: 900
  callouts:
    - { x: 21, y: 33, text: "The data sources the semantic model reads." }
    - { x: 38, y: 25, text: "The semantic model you picked." }
    - { x: 57, y: 42, text: "Every report that uses it, in any workspace folder you gave TrailsBI, with a warning where a visual has a missing field." }
    - { x: 90, y: 47, text: "The details: workspace, format, and how many measures no report uses." }
  caption: The Workspace view on Microsoft's samples arranged as two workspaces.
limits:
  - Reports that aren't saved as Power BI projects in the folders you give it.
  - Excel workbooks, paginated reports and Analyze in Excel connections.
  - "Usage: TrailsBI tells you what references a field, not how often anyone opens the report."
faq:
  - q: If a measure is only used inside another measure, does it count as used?
    a: Yes. TrailsBI follows DAX dependencies all the way to the visuals, so a measure that feeds a measure on a visual is shown as used, with the chain that uses it.
  - q: Does it see measures added in live-connected reports?
    a: Yes. Report-level measures in thin reports are tracked and shown apart from the model's own measures.
  - q: Do I need access to the Power BI service or admin rights?
    a: No. TrailsBI reads the project files on your machine. No sign-in, no tenant admin, no workspace permissions, no XMLA endpoint.
  - q: Can it check reports in other workspaces?
    a: "Yes, if you give it their folders. A report finds its model by name and by the workspace its connection names, so a Dev and a Prod copy of the same model are told apart: <code>trailsbi \"D:\\Git\\Sales Reports\" \"D:\\Git\\Sales Datasets\"</code>."
sources:
  - { text: "Microsoft Learn: Semantic model impact analysis", url: "https://learn.microsoft.com/en-us/power-bi/collaborate-share/service-dataset-impact-analysis" }
  - { text: "Microsoft Learn: Data lineage in Power BI", url: "https://learn.microsoft.com/en-us/power-bi/collaborate-share/service-data-lineage" }
  - { text: "Fabric Ideas: List where a column or measure is used in a report", url: "https://community.fabric.microsoft.com/idea/fbc_ideas/list-where-a-column-or-measure-is-used-in-a-report/4449249" }
related:
  - { title: "Find columns and measures no report uses", url: "/find-unused-columns-measures-power-bi/" }
  - { title: "What breaks if I rename or delete a field?", url: "/power-bi-impact-analysis-rename-delete/" }
  - { title: "The Workspace view", url: "/lineage/workspace/" }
  - { title: "The Lineage view", url: "/lineage/graph/" }
  - { title: "Power BI lineage view vs field-level lineage", url: "/compare/power-bi-lineage-view/" }
---
{% from "macros/components.njk" import cmd with context %}
## Why Power BI can't tell you

Power BI's lineage view works with whole items. It shows which reports and dashboards connect to a semantic model, not which visuals use a particular column or measure.<sup><a href="#r2">2</a></sup> Impact analysis gives you a count of the workspaces, reports and dashboards that might be affected by a change. It needs write permission on the model, and it can't follow a model that lives in another workspace.<sup><a href="#r1">1</a></sup>

So the answer people get on the forums is usually some version of this:

{% quote "fabric-3755459" %}

The request to list where a column or measure is used had 1,006 votes on Microsoft's ideas forum in November 2026, and has been open for about ten years.<sup><a href="#r3">3</a></sup> Until then, the fallback is opening every report, or waiting to see who complains:

{% quote "reddit-r2" %}

## How to find it with TrailsBI

TrailsBI reads the Power BI project files themselves (TMDL for the model, PBIR for the reports), so it can follow a field from the data source to every visual that uses it, across reports.

1. Save the model and its reports as Power BI projects (File, Save as, Power BI project), or use the Git folders your workspaces sync to.
2. Point TrailsBI at the folder that holds them. It writes one HTML page.
   {{ cmd("cmd-where", 'trailsbi lineage "D:\\Git\\Sales workspace"') | safe }}
3. Search for the column or measure and select it. The Lineage view shows what it depends on, then every visual and page that uses it.

For a big folder, list what it holds and build only the model you care about, with every report that uses it:

{{ cmd("cmd-where-model", 'trailsbi lineage "D:\\Git\\Sales workspace" --model "Sales*" --with-reports') | safe }}
