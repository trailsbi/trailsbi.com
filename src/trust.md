---
layout: layouts/page.njk
permalink: /trust/
title: Trust | TrailsBI
description: What TrailsBI reads and never touches, how releases are built and verified, what its output contains, and what is not done yet, for a security review.
extraCss: [pages.css]
breadcrumbs: [{ name: Trust, url: /trust/ }]
---
{% from "macros/components.njk" import cmd with context %}
{#- Short to read (the user, 9 Dec 2026): each section a few plain lines; the exact files, paths and
    switches a security reviewer needs are under "The details", closed until opened. -#}
<h1>Trust</h1>
<p class="lede">TrailsBI is often run on models whose names and logic are sensitive. Here is what it does, in plain words, and what it doesn't do yet.</p>

<h2>In short</h2>
{#- As cards with a tick, as the Trust board shows them (design decision, 2 Jan 2027). -#}
<ul class="trust-short">
  <li><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span><strong>Offline</strong> No network calls, no telemetry, no sign-in. The one exception is <code>trailsbi.fabric</code> in Python, which reads a Fabric workspace only when you call it.</span></li>
  <li><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span><strong>Metadata only</strong> It reads your model and report files, never imported data such as <code>cache.abf</code>.</span></li>
  <li><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span><strong>Read-only</strong> It changes nothing in your project, unless you run <code>--embed</code>.</span></li>
  <li><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span><strong>Nothing to install around it</strong> No admin rights, no registry changes, no packages beyond Python's own.</span></li>
  <li><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span><strong>No AI</strong> Rule-based checks: the same project gives the same findings every time.</span></li>
</ul>

<h2>What it reads</h2>
<p>The files of your semantic models and reports, the Power Query and DAX in them, and the Git commit and branch. It never reads imported data, and never connects to the Power BI service, a gateway or any tenant API, except when you call <code>trailsbi.fabric</code>: it reads the definitions of a workspace's models and reports through the Fabric API with your own sign-in, and writes nothing to the workspace.</p>
<details class="more-facts">
  <summary>The details</summary>
  <ul>
    <li>Models: TMDL folders, <code>model.bim</code>, <code>definition.pbism</code>, <code>modelReference.json</code>.</li>
    <li>Reports: PBIR folders, legacy <code>report.json</code>, <code>definition.pbir</code>.</li>
    <li>Git: the commit and branch, read from <code>.git</code> without running Git, to note them with a saved run.</li>
    <li><code>trailsbi scan</code> searches every text file of the reports and models and the <code>.pbip</code> files next to them. In <code>.pbi</code> folders it reads only <code>unappliedChanges.json</code>.</li>
    <li>A path that leads to another machine (<code>\\server\share</code>) isn't opened, unless the project itself is on that share.</li>
    <li>It installs per user with <code>pip</code> or <code>uv</code>, or runs as one file, <code>trailsbi.pyz</code>, with Python 3.9 or later.</li>
  </ul>
</details>

<h2>What it writes</h2>
<p>Its own reports, from <code>trailsbi lineage</code>, <code>trailsbi diff</code> and <code>trailsbi scan</code>, in the folder you run it in unless you choose another, and <a href="#saved-runs">saved runs</a> in your user profile. Your project's files stay as they are.</p>
<div class="note warn-note">
  <p><strong>The one exception: <code>--embed</code>.</strong> <code>--embed</code>, which you run on purpose, writes the hidden TrailsBI table (one <code>.tmdl</code> file and one line in <code>model.tmdl</code>, or one table in <code>model.bim</code>). In a PBIR report it adds the TrailsBI page (one page folder and its entry in <code>pages/pages.json</code>), the visual's files under <code>CustomVisuals/</code> and the visual's entry in <code>definition/report.json</code>. Run again, it replaces the table and updates the page's <code>visual.json</code>. It touches nothing else.</p>
</div>

<h2>What the output shows</h2>
<p><strong>The reports and saved runs show the project as it is:</strong> names, DAX, Power Query, data source addresses, and anything someone typed in, such as rows in queries, values picked in filters, or a password in a connection string. Share them only where the project files may go. The same goes for the TrailsBI table that <code>--embed</code> writes.</p>
<p>Run <code>trailsbi scan</code> before you share. It finds the passwords, keys and tokens it knows, and typed or picked values. It can't recognize every one, so finding nothing is no proof that there is nothing.</p>
<details class="more-facts">
  <summary>The details</summary>
  <ul>
    <li>The Lineage page is one self-contained HTML file. It loads no outside scripts, fonts or images, and its Content-Security-Policy blocks network access from the page.</li>
    <li>The Diff and Scan pages load nothing either, and have no script.</li>
    <li>Links to trailsbi.com open only when you click them.</li>
    <li>Scan shows a secret's first two characters only, and doesn't show typed or picked values.</li>
  </ul>
</details>

<h2 id="saved-runs">Saved runs</h2>
<p>Each run saves a snapshot in your user profile, so <code>trailsbi diff</code> can compare with it later. It's on by default and nothing is sent anywhere. Turn it off with <code>TRAILSBI_HISTORY=off</code>, or skip one run with <code>--no-save</code>.</p>
<details class="more-facts">
  <summary>The details</summary>
  <ul>
    <li><strong>Where:</strong> <code>%LOCALAPPDATA%\TrailsBI\runs</code> on Windows, <code>~/Library/Application Support/TrailsBI/runs</code> on macOS, <code>~/.local/share/trailsbi/runs</code> on Linux. Only you can read them on macOS and Linux; on Windows they have your profile's permissions. They aren't encrypted.</li>
    <li><strong>What:</strong> everything in the project's report and model files, with the project's folder, the time, the run's name, the Git commit and branch, and a hash. <code>diff</code> won't use a run changed after it was saved, though the hash doesn't stop someone who changes both.</li>
    <li><strong>How long:</strong> the latest 20 unnamed runs of a project and selection, and 20 incomplete ones. Named runs stay until you delete them, also after uninstalling.</li>
    <li><strong>Delete all:</strong> <code>trailsbi runs --all --delete all</code>.</li>
    <li><strong>Elsewhere:</strong> set <code>TRAILSBI_HISTORY</code> to a folder's full path to save runs there.</li>
    <li><strong>Build servers</strong> save nothing unless <code>TRAILSBI_HISTORY</code> names a folder.</li>
  </ul>
</details>

<h2>How releases are built</h2>
<p>Every release is built in GitHub Actions from a public tag in <a href="{{ site.github }}">github.com/trailsbi/trailsbi</a> and published to PyPI with trusted publishing, so no PyPI token is stored anywhere. Each GitHub release has <code>SHA256SUMS.txt</code> with the checksums of the wheel, the source package and <code>trailsbi.pyz</code>. The code is Apache-2.0 and small enough to read.</p>
<details class="more-facts">
  <summary>Check a download</summary>
  <p>On Windows:</p>
  {{ cmd("cmd-hash-win", "certutil -hashfile trailsbi.pyz SHA256") }}
  <p>On macOS or Linux:</p>
  {{ cmd("cmd-hash-nix", "shasum -a 256 trailsbi.pyz") }}
</details>

<h2 id="not-done-today">Not done today</h2>
<ul>
  <li>Code signing of release files.</li>
  <li>An SBOM. With no third-party dependencies it would list only TrailsBI, but some reviews require one.</li>
  <li>Build provenance attestations.</li>
</ul>
<p>If your review needs one, say so on the <a href="/feedback/">feedback page</a>.</p>

<h2>Report a vulnerability</h2>
<p>Privately, through <a href="{{ site.github }}/security/advisories/new">GitHub's vulnerability reporting</a>. Please don't open a public issue.</p>

<h2>Privacy</h2>
<p>The tool and the visual collect nothing about you or your reports, and this website counts visits without cookies. See the <a href="/privacy/">privacy policy</a>.</p>
