---
layout: layouts/article.njk
permalink: /power-bi-impact-analysis-rename-delete/
ogImage: /img/og/rename-impact.png
title: "What breaks if I rename or delete a Power BI field?"
question: What breaks if I rename or delete this field?
description: "See every visual a rename or delete would break, across all reports on a Power BI model, including visuals already showing missing-field errors."
lede: "How to see every visual a rename or delete would break, across all the reports on a model, and find the ones already showing \"Something's wrong with one or more fields\"."
updated: 2026-11-16
appliesTo: Applies to TrailsBI 1.9 and Power BI projects (PBIP)
jsonld: article
extraCss: [pages.css]
tags: problem
persona: Developer of a shared model
breadcrumbs:
  - { name: Problems, url: /problems/ }
figure:
  img: /img/rs-reports.jpg
  alt: "TrailsBI Reports view on Microsoft's Regional Sales sample: each page drawn as a canvas preview, with the fields each visual uses"
  width: 1600
  height: 900
  caption: The Reports view on Microsoft's Regional Sales sample. Each visual lists the fields it uses, and fields the model no longer has are flagged.
limits:
  - Reports that aren't saved as Power BI projects in the folders you give it.
  - Excel workbooks and paginated reports connected to the model.
  - It finds what would break. It doesn't rename fields or repair visuals for you.
faq:
  - q: Why do reports break when I rename a measure?
    a: Reports refer to columns and measures by name. When the name changes in the model, live-connected reports still ask for the old name and the visual shows an error. Microsoft describes this as by design.
  - q: Can I check a change before I publish it?
    a: Yes. Make the change in the project, run TrailsBI on the model and its reports, and look at "Fields missing from the semantic model" in the Health view. Every visual that refers to the old name is listed.
  - q: Does Power BI's impact analysis not do this?
    a: Impact analysis counts the workspaces, reports and dashboards that might be affected. It doesn't say which visuals use the field, it needs write permission, and it can't follow a model in another workspace.
  - q: Renaming fields to make them clearer for Copilot sounds risky. Is it?
    a: It is the same risk as any rename. Check first which visuals use each field, rename, then confirm nothing is listed as missing.
sources:
  - { text: "Fabric Community: Changing name of a measure results in broken visuals in related reports", url: "https://community.fabric.microsoft.com/discussions/power-bi-web-app/changing-name-of-a-measure-results-in-broken-visuals-in-related-reports/1017199" }
  - { text: "Microsoft Learn: Semantic model impact analysis", url: "https://learn.microsoft.com/en-us/power-bi/collaborate-share/service-dataset-impact-analysis" }
  - { text: "Data Goblins: Something is wrong with one or more fields", url: "https://data-goblins.com/power-bi/something-is-wrong-with-one-or-more-fields" }
related:
  - { title: "Where is this measure used?", url: "/power-bi-where-used/" }
  - { title: "Column-level lineage from source to visual", url: "/power-bi-column-level-lineage/" }
  - { title: "The Reports view", url: "/lineage/reports/" }
  - { title: "Power BI lineage view vs field-level lineage", url: "/compare/power-bi-lineage-view/" }
---
{% from "macros/components.njk" import cmd with context %}
## Why renames break reports

A report refers to the model's columns and measures by name. Rename a measure in the model and every report that is live-connected to it keeps asking for the old name. The visual then shows the grey box with "Something's wrong with one or more fields", and its Fix this button removes the field rather than finding the new one.<sup><a href="#r3">3</a></sup>

{% quote "fabric-1017199-op" %}

The answer from Microsoft in that thread:<sup><a href="#r1">1</a></sup>

{% quote "fabric-1017199-ms" %}

Impact analysis in the Power BI service tells you how many reports might be affected, not which visuals use the field.<sup><a href="#r2">2</a></sup> Renames are becoming more common as teams tidy names for Copilot, and the answer hasn't changed:

{% quote "reddit-r3" %}

{% quote "reddit-r3-ms" %}

## How to check before you change it

TrailsBI reads the model and the reports as files, so you can check a change before anyone opens a report.

1. Before the change, select the field in the Lineage view to see every visual and page that uses it, in every report you gave TrailsBI.
2. Make the change in the Power BI project.
3. Run TrailsBI again on the model and its reports:
   {{ cmd("cmd-rename", 'trailsbi lineage "D:\\Git\\Sales workspace" --model "Sales" --with-reports') | safe }}
4. In the Health view, "Fields missing from the semantic model" lists every visual and filter that still refers to a name the model no longer has. The Reports view shows each one on its page.
