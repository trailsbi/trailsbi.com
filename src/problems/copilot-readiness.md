---
draft: true
layout: layouts/article.njk
permalink: /power-bi-copilot-readiness-check/
title: "Is your Power BI semantic model ready for Copilot?"
question: Is my semantic model ready for Copilot?
description: Check a Power BI semantic model against the structural checks Microsoft recommends for Copilot, scored, with the tables, columns and measures each finding is about.
lede: How to check a semantic model against the structural foundations Microsoft recommends for Copilot, before rollout, and what a static check can and can't tell you.
updated: 2026-11-16
appliesTo: Applies to TrailsBI 1.9 and Power BI projects (PBIP)
jsonld: article
extraCss: [pages.css]
tags: problem
persona: Copilot-readiness preparer
breadcrumbs:
  - { name: Problems, url: /problems/ }
figure:
  img: /img/cma-ai.jpg
  alt: "TrailsBI AI Readiness view on Microsoft's Competitive Marketing Analysis sample: an overall score and findings grouped by area"
  width: 1600
  height: 900
  caption: The AI Readiness view on Microsoft's Competitive Marketing Analysis sample.
limits:
  - It checks the model's structure and metadata. It can't run Copilot, so it can't prove Copilot will answer a question correctly.
  - Settings that live in the Power BI service, such as Approved for Copilot and verified answers, aren't in the project files.
  - Microsoft changes Copilot often. Test with real questions as part of every release.
faq:
  - q: Will adding descriptions fix Copilot's answers?
    a: Not for questions about the data. Microsoft says Copilot uses descriptions for DAX queries and search, not when users ask questions about the semantic model. Its recommended order is the AI data schema, then verified answers, then AI instructions, then descriptions.
  - q: Do I need Copilot or Fabric capacity to run the check?
    a: No. TrailsBI reads the project files on your machine, so you can check a model before you have Copilot access.
  - q: Is the score a guarantee?
    a: No. It measures structural readiness. Microsoft describes AI readiness as a release practice, not a one-time checklist, so test with real questions too.
sources:
  - { text: "Microsoft Learn: Prepare data for AI, FAQ", url: "https://learn.microsoft.com/en-us/power-bi/create-reports/copilot-prepare-data-ai-faq" }
  - { text: "Microsoft Learn: Optimize your semantic model for Copilot", url: "https://learn.microsoft.com/en-us/power-bi/create-reports/copilot-evaluate-data" }
  - { text: "Microsoft Learn training: Validate AI readiness", url: "https://learn.microsoft.com/en-gb/training/modules/fabric-prepare-semantic-layer/6-validate-readiness" }
related:
  - { title: "What breaks if I rename or delete a field?", url: "/power-bi-impact-analysis-rename-delete/" }
  - { title: "The AI Readiness view", url: "/lineage/ai-readiness/", draft: true }
  - { title: "The Health view", url: "/lineage/health/" }
  - { title: "Copilot doesn't read your descriptions when users ask questions", url: "/blog/copilot-descriptions-semantic-model/", draft: true }
---
{% from "macros/components.njk" import cmd with context %}
## Why Copilot gets it wrong

When Copilot gives a poor answer, the cause is usually the model, not the question. Microsoft puts it plainly: instructions can't correct inaccurate relationships or inappropriate aggregations, so fix the model first.<sup><a href="#r2">2</a></sup>

{% quote "fabric-4886125" %}

That complaint has a documented explanation: Copilot uses field descriptions for DAX queries and search, not when users ask questions about the semantic model.<sup><a href="#r1">1</a></sup>

## How to check it with TrailsBI

TrailsBI's AI Readiness view checks the foundations Copilot relies on, as written in the project files: Q&A switched on, explicit measures, a star schema, a marked date table, then naming and AI instructions. It gives one score from 0 to 100% for structural readiness, and each finding lists the tables, columns and measures it is about.

{{ cmd("cmd-copilot", 'trailsbi lineage "D:\\Reports\\Sales" --open') | safe }}

Fix the findings in order, then test the model with the questions your users will actually ask.
