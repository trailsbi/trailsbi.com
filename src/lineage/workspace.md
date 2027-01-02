---
layout: layouts/lineage-view.njk
permalink: /lineage/workspace/
title: "Workspace view: lineage across Power BI reports and models"
heading: "Workspace"
description: "The TrailsBI Workspace view maps every data source, semantic model and report in one or more workspace folders, and can write a page per model."
lede: "Point TrailsBI at a workspace folder, or several, and see every data source, semantic model and report in one map, with reports joined to the models they use."
updated: 2026-11-16
extraCss: [pages.css]
tags: lineageView
order: 1
breadcrumbs:
  - { name: Docs, url: /docs/ }
figure:
  img: /samples/img/ws-overview.jpg
  alt: "TrailsBI Workspace view on Microsoft's samples arranged as two workspaces, with the Competitive Marketing Analysis semantic model and its three reports selected"
  width: 1600
  height: 900
  caption: "The Workspace view across two workspace folders of Microsoft's samples."
sample:
  href: /samples/live/ws.html
  name: "Multiple workspaces"
  view: "Workspace"
answers:
  - { title: "Where is this measure used?", url: "/power-bi-where-used/" }
  - { title: "How do I document a Power BI model?", url: "/document-power-bi-model/" }
related:
  - { title: "The Lineage view", url: "/lineage/graph/" }
  - { title: "The Model view", url: "/lineage/model/" }
  - { title: "The Reports view", url: "/lineage/reports/" }
  - { title: "The Health view", url: "/lineage/health/" }
  - { title: "The TrailsBI visual in Power BI", url: "/lineage/power-bi-visual/" }
---
{% from "macros/components.njk" import cmd with context %}
## What it shows

- Columns from data source to semantic model to report, with lines for what feeds what.
- Click any card to highlight everything upstream and downstream of it.
- Reports live-connected to a model that the folders also hold are joined to it, even across workspaces. A report finds its model by name and by the workspace its connection names, so a Dev and a Prod copy are told apart.
- Scope, in the toolbar, picks which models, reports or whole workspaces every other view shows. **Save Scope** saves the choice as a filter file, so you can build just that with `--filter`.

## Build part of a folder

List what a folder holds, then build only what you need. Names may be display names or paths, and wildcards work.

{{ cmd("cmd-ws-list", 'trailsbi "D:\\Git\\Sales workspace" --list') | safe }}

{{ cmd("cmd-ws-model", 'trailsbi "D:\\Git\\Sales workspace" --model "Sales*" --with-reports') | safe }}

## One page per model

`--split` writes one page per semantic model, with every report that uses it wherever that report lives, so each model's owner gets a page of their own. Reports on models the folders don't hold get a page per published model.

{{ cmd("cmd-ws-split", 'trailsbi "D:\\Git\\Sales Reports" "D:\\Git\\Sales Datasets" --split -o "D:\\Lineage pages"') | safe }}
