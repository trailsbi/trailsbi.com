---
draft: true
layout: layouts/article.njk
permalink: /blog/copilot-descriptions-semantic-model/
title: "Copilot doesn't read your descriptions when users ask questions"
question: Copilot doesn't read your descriptions when users ask questions
description: Microsoft's own documentation says Copilot uses semantic model descriptions for DAX queries and search, not for answering questions about the data. What it does read.
lede: Many teams start Copilot preparation by writing descriptions for every column and measure. Microsoft's documentation says that is not what Copilot reads when users ask questions about the data.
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
  - { text: "Microsoft Learn: Prepare data for AI, FAQ", url: "https://learn.microsoft.com/en-us/power-bi/create-reports/copilot-prepare-data-ai-faq" }
  - { text: "Microsoft Learn: Optimize your semantic model for Copilot", url: "https://learn.microsoft.com/en-us/power-bi/create-reports/copilot-evaluate-data" }
  - { text: "Tabular Editor: Writing good descriptions for semantic model columns and measures", url: "https://tabulareditor.com/blog/writing-good-descriptions-for-semantic-model-columns-and-measures" }
  - { text: "Fabric Community: Copilot Not Reading Semantic Model Field Descriptions", url: "https://community.fabric.microsoft.com/discussions/power-bi-designer/copilot-not-reading-semantic-model-field-descriptions/4881592" }
related:
  - { title: "Is my semantic model ready for Copilot?", url: "/power-bi-copilot-readiness-check/", draft: true }
  - { title: "What breaks if I rename or delete a field?", url: "/power-bi-impact-analysis-rename-delete/" }
---
"Add descriptions" is near the top of most Copilot readiness checklists. It is good modelling practice. But if the goal is better answers when people ask Copilot about their data, Microsoft's own capability table says descriptions are not part of it.

## What Microsoft's documentation says

In the Prepare data for AI FAQ, Microsoft lists which preparation features apply to which Copilot experiences. For "ask a question about my semantic model", the AI data schema, verified answers and AI instructions apply. Descriptions don't: Copilot uses them for DAX queries and search, and Microsoft says they will play a larger role in future capabilities.<sup><a href="#r1">1</a></sup>

That explains a common forum complaint:<sup><a href="#r4">4</a></sup>

{% quote "fabric-4886125" %}

## What Copilot does read

Microsoft's recommended order of work is: the AI data schema (which fields Copilot should consider), verified answers, AI instructions, then descriptions.<sup><a href="#r1">1</a></sup> Below all of that sits the model itself. Microsoft is explicit that instructions can't correct inaccurate relationships or inappropriate aggregations, so fix those first.<sup><a href="#r2">2</a></sup>

Where descriptions are used, Copilot reads only the first 200 characters, so put the meaning, units and disambiguation first.<sup><a href="#r2">2</a></sup> Tabular Editor's advice is to describe objects where ambiguity actually exists, rather than aiming for 100% coverage, and not to rely on AI-generated descriptions.<sup><a href="#r3">3</a></sup>

## What this means for a readiness check

A structural readiness check should weight the foundations first: explicit measures, a star schema, a marked date table, clear names and AI instructions. Description coverage still matters for search and DAX, and for the humans maintaining the model, but it shouldn't dominate a Copilot score. That is the direction TrailsBI's [Copilot readiness check](/power-bi-copilot-readiness-check/) takes.
