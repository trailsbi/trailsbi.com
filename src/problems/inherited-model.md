---
layout: layouts/article.njk
permalink: /inherited-power-bi-model/
ogImage: /img/og/inherited-model.jpg
title: "Inherited a Power BI model? Understand it before you change it"
question: Inherited a Power BI model?
description: Understand an inherited Power BI model before you change it. See every table, measure, relationship and report that depends on it in one offline page.
lede: How to understand a semantic model and its reports that someone else built, before the first change request arrives, without breaking anything along the way.
updated: 2026-11-16
appliesTo: Applies to TrailsBI 1.9 and Power BI projects (PBIP)
jsonld: article
extraCss: [pages.css]
tags: problem
persona: Inheritor of someone else's model
breadcrumbs:
  - { name: Problems, url: /problems/ }
figure:
  img: /img/hr-lineage-home.jpg
  alt: "TrailsBI Lineage view on Microsoft's Human Resources sample, showing how data sources, tables, measures, visuals and pages connect"
  width: 1600
  height: 900
  caption: The Lineage view on Microsoft's Human Resources sample.
limits:
  - It can only explain what is in the project files. Business meaning that was never written down stays with the people who know it.
  - Reports that aren't saved as Power BI projects in the folders you give it.
  - It reads and explains. It doesn't change the model.
faq:
  - q: I only have a .pbix file. Does that work?
    a: Save it as a Power BI project first (File, Save as, Power BI project). TrailsBI reads that folder.
  - q: Will running TrailsBI change anything in the project?
    a: No. It only reads the project's files. It writes one HTML page, where you choose, and saves a snapshot of the run in your user profile to compare with later. The one exception is --embed, which you run on purpose to add the TrailsBI visual to a report.
  - q: Can I hand the result to someone else?
    a: Yes. The page is one HTML file with no external scripts, so it opens in any browser, offline. It holds names, DAX and data source addresses, and what someone typed into the project, such as a password, so share it where that is allowed.
sources:
  - { text: "r/PowerBI: I inherited this report today", url: "https://www.reddit.com/r/PowerBI/comments/1x0aizl/i_inherited_this_report_today_ive_now_coined_the/" }
  - { text: "r/PowerBI: Tabular model clean up", url: "https://www.reddit.com/r/PowerBI/comments/1q4lhjs/tabular_model_clean_up/" }
  - { text: "Microsoft Learn: Power BI Desktop projects (PBIP)", url: "https://learn.microsoft.com/en-us/power-bi/developer/projects/projects-overview" }
related:
  - { title: "Document a Power BI model", url: "/document-power-bi-model/" }
  - { title: "Where is this measure used?", url: "/power-bi-where-used/" }
  - { title: "The Model view", url: "/lineage/model/" }
  - { title: "The Health view", url: "/lineage/health/" }
---
{% from "macros/components.njk" import cmd with context %}
## Where to start

An inherited model rarely comes with a handover. The questions are always the same: where does this number come from, which reports use this table, and what can I change without someone noticing the next morning.

{% quote "reddit-r5" %}

Opening each report and each measure in Power BI Desktop answers them one at a time. What helps is seeing the whole thing at once: sources, tables, relationships, measures with their DAX, and the reports and visuals that depend on them.<sup><a href="#r1">1</a></sup>

## How TrailsBI helps

Run TrailsBI on the model and its reports and you get one page with five views of the same project:

- **Lineage:** follow any number from the visual back to its source, or any column forward to every visual that uses it.
- **Model:** every table, column, measure and relationship, with the DAX and Power Query one click away, and a relationship diagram laid out for you.
- **Reports:** each page drawn as a canvas preview, with the fields each visual uses.
- **Health:** Microsoft's Best Practice Analyzer rules plus checks such as fields nothing in your reports uses and visuals with missing fields.
- **AI Readiness:** the structural checks Microsoft recommends before rolling out Copilot.

{{ cmd("cmd-inherited", 'trailsbi lineage "D:\\Reports\\Sales" --open') | safe }}

Start with the Health view to see what needs attention, then use Lineage before each change to see what it touches.
