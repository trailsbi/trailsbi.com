---
layout: layouts/page.njk
permalink: /about/
title: About TrailsBI
description: Who makes TrailsBI, the free and open source lineage, scan and diff tools for Power BI projects, how it is licensed, and how to reach us.
extraCss: [pages.css]
breadcrumbs: [{ name: About, url: /about/ }]
---
{#- The about page (Adnaan, 27 Dec 2026, for the audit's "about page linked from the homepage"). It names no
    person: TrailsBI is a company in formation and speaks as the TrailsBI Team. -#}
<h1>About TrailsBI</h1>
<p class="lede">TrailsBI makes free tools for Power BI projects. They read a project on your computer and show where every field comes from, what a change breaks, and what shouldn't leave with it.</p>

<h2>What we make</h2>
<ul>
  <li><strong><a href="/lineage/">Lineage</a></strong> maps every field from data source to visual, with model health and AI readiness.</li>
  <li><strong><a href="/scan/">Scan</a></strong> finds passwords, keys and typed data in a project before you share it.</li>
  <li><strong><a href="/diff/">Diff</a></strong> compares two versions of a project and says what a change breaks.</li>
  <li>The <strong><a href="/lineage/power-bi-visual/">TrailsBI visual</a></strong> shows the same views inside Power BI.</li>
</ul>
<p>They run offline, read metadata and never your data, and need no sign-in. The <a href="/trust/">trust page</a> has the details.</p>

<h2>Who we are</h2>
<p>TrailsBI is made by the TrailsBI Team. TrailsBI is a company in formation: until it is registered, the project and this website are run by its founding team under the TrailsBI name.</p>

<h2>Open source</h2>
<p>The tool and the visual are open source under the Apache License 2.0, and free to use with no sign-in, no trial and no limits. The code is on GitHub: <a href="{{ site.github }}">trailsbi/trailsbi</a> and <a href="{{ site.visualRepo }}">trailsbi/trailsbi-visual</a>. Every release is built from a public tag.</p>

<h2>Working with us</h2>
<p>We are looking for <a href="/design-partners/">design partners</a>: Power BI teams who try TrailsBI on their own models and shape what comes next.</p>

<h2>Contact</h2>
<ul>
  <li>General questions: <a href="mailto:{{ site.email }}">{{ site.email }}</a></li>
  <li>Design partners: <a href="mailto:{{ site.partnerEmail }}">{{ site.partnerEmail }}</a></li>
  <li>Problems and feature requests: <a href="/support/">support</a></li>
</ul>
<p>Power BI is a trademark of Microsoft. TrailsBI is not affiliated with or endorsed by Microsoft.</p>
