---
layout: layouts/page.njk
title: Support for TrailsBI
description: Get help with TrailsBI, the offline lineage and model health tool for Power BI projects. Report a problem, ask for a feature, or contact us privately.
permalink: /support/
extraCss: [pages.css, live.css]
livePage: true
bodyClass: box-page no-frame
---
<h1>Get support</h1>
<p class="lede">TrailsBI is free and open source. Help comes from the people who build it, as quickly as we can manage.</p>

{#- The routes as the Articles page's cards, like Feedback's: the first across the page, the other two under
    it, side by side (the user, 9 Dec 2026). -#}
<ul class="post-cards box-cards first-wide">
  <li class="card">
    <h2>Report a problem or ask for a feature</h2>
    <p class="post-lede">Open an issue on GitHub. The form asks for what we need to reproduce it.</p>
    <p class="post-foot"><a class="read" href="https://github.com/trailsbi/trailsbi/issues/new/choose">TrailsBI issues →</a><a class="read" href="https://github.com/trailsbi/trailsbi-visual/issues">Power BI visual issues →</a></p>
  </li>
  <li class="card">
    <h2>Email us</h2>
    <p class="post-lede">For anything you would rather not post in public.</p>
    <p class="post-foot"><span class="meta-line">Email</span><a class="read" href="mailto:{{ site.email }}">{{ site.email }}</a></p>
  </li>
  <li class="card">
    <h2>Report a security issue</h2>
    <p class="post-lede">Privately, through GitHub's security advisories, never in a public issue.</p>
    <p class="post-foot"><span class="meta-line">GitHub</span><a class="read" href="https://github.com/trailsbi/trailsbi/security/advisories/new">Report privately →</a></p>
  </li>
</ul>

<div class="card note box-note">
  <p><strong>Never attach a client's project.</strong> No real table names, screenshots, <code>cache.abf</code> or TrailsBI table. If you can, reproduce the problem on one of Microsoft's <a href="/samples/">sample reports</a>.</p>
  <p><strong>Include</strong> your Python version, whether the model is TMDL or model.bim, the full error message, and the output of:</p>
  <div class="cmd"><code id="cmd-version">trailsbi --version</code><button class="copy" type="button" data-copy="cmd-version" aria-label="Copy" title="Copy"><svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" focusable="false"><rect x="5.5" y="5.5" width="8.5" height="8.5" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M10.5 3.5V3A1.5 1.5 0 0 0 9 1.5H3A1.5 1.5 0 0 0 1.5 3v6A1.5 1.5 0 0 0 3 10.5h.5" fill="none" stroke="currentColor" stroke-width="1.4"/></svg></button></div>
</div>

<h2>Common questions</h2>
<div class="faq">
  <details id="not-recognized"><summary>'trailsbi' is not recognized after pip install</summary><p>On Windows, Python from the Microsoft Store or the Python install manager puts commands installed with pip in a Scripts folder that is not on your PATH. pip warns about it while installing. The fix takes a minute and needs no admin rights:</p>
    <ol>
      <li>Open the Start menu and search for <strong>Edit environment variables for your account</strong>.</li>
      <li>Select <strong>Path</strong> and click <strong>Edit</strong>.</li>
      <li>Click <strong>New</strong> and paste the folder from pip's warning. It ends in <code>\Scripts</code>.</li>
      <li>Click <strong>OK</strong>, then <strong>OK</strong> again, and run <code>trailsbi</code> in a new PowerShell or Command Prompt window: windows that were already open keep the old PATH.</li>
    </ol>
    <p><strong>Installed with uv?</strong> Run <code>uv tool update-shell</code> once, which adds uv's tool folder to your PATH, then open a new terminal.</p>
    <p><strong>Still not recognized?</strong> Check which Python pip used with <code>python -m pip --version</code>, and that <code>pip install trailsbi</code> ran with that same Python. Or use <code>python -m trailsbi</code>, which needs no PATH change.</p></details>
  <details><summary>I only have a .pbix file</summary><p>In Power BI Desktop: File, Save as, Power BI project (.pbip). TrailsBI reads that folder.</p></details>
  <details><summary>I can't see the TrailsBI page</summary><p>It is hidden in view mode: in Power BI Desktop it shows among the page tabs with a hidden-page icon; report readers in the service never see it. If <code>--embed</code> said it did not add the page, the report is not in the PBIR format: in Desktop turn on File, Options and settings, Options, Preview features, "Store reports using enhanced metadata format (PBIR)", save, and run <code>--embed</code> again.</p></details>
  <details><summary>The visual says to add the Chunk column</summary><p>You added the visual yourself. Run <code>trailsbi "your-pbip-project-path" --embed</code> with the project closed in Power BI Desktop, open it and refresh. The table is hidden: in the Data pane, turn on View hidden, then drag TrailsBI Chunk onto the visual. Or use the TrailsBI page that <code>--embed</code> adds, which is already set up.</p></details>
  <details><summary>The visual says the TrailsBI table was written by an older trailsbi</summary><p>Visual 1.0.1 and later read a one-column table that trailsbi 1.2.2 and later write. Update TrailsBI, then run <code>trailsbi "your-pbip-project-path" --embed</code> again with the project closed, open it and refresh.</p>
    <div class="cmd"><span class="pm" role="group" aria-label="Update with"><button type="button" data-pm="pip" aria-pressed="true">pip</button><button type="button" data-pm="uv" aria-pressed="false">uv</button></span><code id="cmd-update" data-pip="pip install -U trailsbi" data-uv="uv tool upgrade trailsbi">pip install -U trailsbi</code><button class="copy" type="button" data-copy="cmd-update" aria-label="Copy" title="Copy"><svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" focusable="false"><rect x="5.5" y="5.5" width="8.5" height="8.5" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M10.5 3.5V3A1.5 1.5 0 0 0 9 1.5H3A1.5 1.5 0 0 0 1.5 3v6A1.5 1.5 0 0 0 3 10.5h.5" fill="none" stroke="currentColor" stroke-width="1.4"/></svg></button></div></details>
  <details><summary>The visual says a part of the TrailsBI data is missing</summary><p>Remove any filters on the visual, or on the page, that apply to the TrailsBI table, and refresh the table.</p></details>
  <details><summary>The visual is blocked in the Power BI service</summary><p>The visual that <code>--embed</code> adds is saved the way a visual imported from a file is, so it needs the tenant setting <em>Allow visuals created using the Power BI SDK</em>. If it is off, ask your Power BI admin to turn it on or to add the TrailsBI visual as an organizational visual. The TrailsBI visual from AppSource doesn't need that setting: in Power BI Desktop, choose Get more visuals in the Visualizations pane and add TrailsBI, or <a href="{{ site.marketplace }}">get it on Microsoft Marketplace</a>, then drag the hidden TrailsBI Chunk column onto it.</p></details>
  <details><summary>The visual shows old results</summary><p>The visual shows the TrailsBI table as of your last <code>--embed</code>. After changing the model or report, run <code>trailsbi --embed</code> again and refresh.</p></details>
</div>
