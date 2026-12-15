---
layout: layouts/article.njk
permalink: /document-power-bi-model/
ogImage: /img/og/document-model.jpg
title: "Document a Power BI model: every table, column and measure with its DAX"
question: How do I document a Power BI model?
description: Document a Power BI semantic model in one offline HTML page, with every table, column, measure and its DAX, the relationships, and the reports that use them.
lede: How to produce one page that documents a semantic model and its reports, with every table, column and measure, the DAX and Power Query behind them, and the relationships, that you can hand over or attach to a pull request.
updated: 2026-11-16
appliesTo: Applies to TrailsBI 1.9 and Power BI projects (PBIP)
jsonld: article
extraCss: [pages.css]
tags: problem
persona: BI developer or consultant
breadcrumbs:
  - { name: Problems, url: /problems/ }
figure:
  img: /img/ra-diagram.jpg
  alt: "TrailsBI Model view on Microsoft's Retail Analysis sample: the relationship diagram with cardinality and filter direction on each line"
  width: 1600
  height: 900
  caption: The relationship diagram in the Model view, on Microsoft's Retail Analysis sample.
limits:
  - It documents what is in the files. Descriptions the model doesn't have stay empty, and it won't write them for you.
  - Reports that aren't saved as Power BI projects in the folders you give it.
  - The page holds names, DAX and data source addresses, and what someone typed into the project, such as a password. Share it where that is allowed.
faq:
  - q: Can I keep the documentation up to date automatically?
    a: Yes. TrailsBI is a command-line tool, so a pipeline can run it on every commit and publish the HTML page alongside the project.
  - q: Can I export the relationship diagram?
    a: Yes, as PNG or SVG, with table and column names hidden if you want to share the shape of the model without its names.
  - q: Does it include measures defined in thin reports?
    a: Yes. Report-level measures in live-connected reports are listed apart from the model's own measures.
  - q: Can I write one page per model for each owner?
    a: Yes. --split writes one page per semantic model, with every report that uses it, into one folder.
sources:
  - { text: "Fabric Community: Is there a way to retrieve all measures?", url: "https://community.fabric.microsoft.com/discussions/power-bi-designer/is-there-a-way-to-retrieve-all-measures/144939" }
  - { text: "Fabric Community: Pull All DAX expressions", url: "https://community.fabric.microsoft.com/discussions/power-bi-designer/pull-all-dax-expressions/1407683" }
  - { text: "Chris Webb: Documenting Power BI semantic models with Fabric data agents", url: "https://blog.crossjoin.co.uk/2025/05/04/documenting-power-bi-semantic-models-with-fabric-data-agents/" }
related:
  - { title: "Inherited a Power BI model?", url: "/inherited-power-bi-model/" }
  - { title: "The Model view", url: "/lineage/model/" }
  - { title: "The Workspace view and --split", url: "/lineage/workspace/" }
  - { title: "Column-level lineage from source to visual", url: "/power-bi-column-level-lineage/" }
---
{% from "macros/components.njk" import cmd with context %}
## Why it's still a chore

Listing every measure with its DAX is one of the oldest questions on the Power BI forums, first asked in 2017 and still getting replies.<sup><a href="#r1">1</a></sup>

{% quote "fabric-144939" %}

The usual answers involve DAX Studio queries, scripts or paid tools, each with a catch:<sup><a href="#r2">2</a></sup>

{% quote "fabric-1407683-2025" %}

Chris Webb has written that documenting a model is so tedious that most people simply skip it.<sup><a href="#r3">3</a></sup>

## How to document it with TrailsBI

TrailsBI reads the project files and writes one self-contained HTML page:

- every table, column and measure, with its DAX or Power Query, data type, format and description;
- a relationship diagram with cardinality and filter direction on every line;
- each report page with the fields each visual uses;
- the lineage from every data source to every visual.

{{ cmd("cmd-document", 'trailsbi lineage "D:\\Reports\\Sales" -o "Sales model.html"') | safe }}

For a workspace with several models, write one page per model, each with the reports that use it:

{{ cmd("cmd-split", 'trailsbi lineage "D:\\Git\\Sales workspace" --split -o "D:\\Model pages"') | safe }}
