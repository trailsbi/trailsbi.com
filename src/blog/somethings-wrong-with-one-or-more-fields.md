---
draft: true
layout: layouts/article.njk
permalink: /blog/somethings-wrong-with-one-or-more-fields/
title: "Something's wrong with one or more fields: find every broken visual at once"
question: Why do my visuals say "Something's wrong with one or more fields"?
description: Power BI shows this error when a visual refers to a field the semantic model no longer has. Why it happens after a rename, and how to list every broken visual across your reports at once.
lede: The error means a visual asks for a column or measure the semantic model doesn't have any more, usually after a rename or a delete. Power BI shows it one visual at a time. Here is why it happens and how to find all of them before your users do.
date: 2026-12-01
published: 2026-12-01
updated: 2026-12-01
jsonld: post
extraCss: [pages.css]
tags: post
breadcrumbs:
  - { name: Articles, url: /blog/ }
sources:
  - { text: "Fabric Community: Something's wrong with one or more fields - Template", url: "https://community.fabric.microsoft.com/discussions/power-bi-designer/somethings-wrong-with-one-or-more-fields---template/2543046" }
  - { text: "Fabric Community: Changing name of a measure results in broken visuals in related reports", url: "https://community.fabric.microsoft.com/discussions/power-bi-web-app/changing-name-of-a-measure-results-in-broken-visuals-in-related-reports/1017199" }
  - { text: "Fabric Community: Fix this Something's wrong with one or more fields", url: "https://community.fabric.microsoft.com/discussions/power-bi-designer/fix-this-somethings-wrong-with-one-or-more-fields-/2954348" }
  - { text: "Microsoft Learn: Power BI Desktop projects (PBIP)", url: "https://learn.microsoft.com/en-us/power-bi/developer/projects/projects-overview" }
related:
  - { title: "What breaks if I rename or delete a field?", url: "/power-bi-impact-analysis-rename-delete/" }
  - { title: "Where is this measure used?", url: "/power-bi-where-used/" }
  - { title: "The Health view", url: "/features/health/" }
---
You open a report and a visual that worked yesterday shows "Something's wrong with one or more fields". Select **See details** and Power BI lists the fields that need to be fixed, for that one visual.<sup><a href="#r1">1</a></sup> If the model has many reports, you only find the rest when someone opens them.

## Why it happens

Reports refer to fields by name. When a column or measure in the semantic model is renamed or deleted, every visual and filter that used the old name asks for something the model no longer has, and shows the error.

On a shared semantic model this reaches further than you might expect. A rename doesn't flow out to the reports built on the model, and Microsoft's answer in a long-running forum thread is that this is intended:<sup><a href="#r2">2</a></sup>

{% quote "fabric-1017199-ms" %}

So one tidy-up in the model can break visuals in reports you never opened, owned by other people, in other workspaces.

## Why it's hard to fix from the error

The error tells you that a visual is broken and which field it wanted. It doesn't tell you which other visuals and reports have the same problem. Once a visual has broken, it can also be hard to tell what it used to show. One user put it plainly after a visual broke:<sup><a href="#r3">3</a></sup>

{% quote "fabric-2954348" %}

That leaves two common routes: open every report and click through every page, or wait for people to report broken visuals.

## Find every broken visual at once

If the model and its reports are saved as Power BI projects (PBIP), each report's visuals and the fields they use are stored as plain text files.<sup><a href="#r4">4</a></sup> TrailsBI reads those files for the model and the reports you point it at, and checks every field reference against the model:

1. Save the model and its reports as Power BI projects, or use the Git folders your workspaces sync to.
2. Run TrailsBI on the folder: `trailsbi "D:\Git\Sales workspace" --model "Sales" --with-reports`
3. Open **Health** and look at **Fields missing from the semantic model**. It lists every field that a visual or filter refers to but the model doesn't have, and which visuals use it.
4. Open **Reports** to see each broken visual on its page.

Because the report files still hold the old field name, the list also answers the "what was there" question: it shows the name each visual is asking for.

## Fix it, then check again

For each missing field, either put the name back in the model or point the visuals at the new field in Power BI Desktop. Then run TrailsBI again: when the list is empty, no visual in those reports refers to a field the model doesn't have.

Better still, run the same check before you publish a rename, so nothing breaks in the first place. [What breaks if I rename or delete a field?](/power-bi-impact-analysis-rename-delete/) walks through that check step by step. TrailsBI sees the reports in the folders you give it, so reports not saved as Power BI projects aren't checked.
