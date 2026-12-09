---
layout: layouts/page.njk
permalink: /setup/
title: Install TrailsBI
description: Install TrailsBI with pip, uv or as a single file, with no admin rights, then run it on a Power BI project and keep it up to date.
extraCss: [pages.css]
breadcrumbs: [{ name: Installation, url: /setup/ }]
---
{% from "macros/components.njk" import cmd with context %}
<h1>Installation</h1>
<p class="lede">TrailsBI needs Python 3.9 or later and nothing else. Pick one way to install it, then run it on a Power BI project.</p>

<h2>Before you start</h2>
<p>New to this? You don't need to know any programming. TrailsBI is a small program written in Python, a free language your computer needs to run it. pip comes with Python and downloads TrailsBI for you. You type a few commands, once, in PowerShell, which comes with Windows.</p>
<ol class="prereq">
  <li><strong>Open PowerShell.</strong> Open the Start menu, type <strong>PowerShell</strong> and press Enter. To run a command from this page, click the copy button next to it, right-click in PowerShell to paste it, and press Enter.</li>
  <li><strong>Check for Python.</strong> Run this. If it shows Python 3.9 or later, you have it: go to Install.
    {{ cmd("cmd-python", "python --version") }}
    If it says <code>python</code> is not recognized, or the Microsoft Store opens, get Python first.</li>
  <li><strong>Get Python.</strong> In the Microsoft Store, install <strong>Python Install Manager</strong> from the Python Software Foundation. It is free and needs no admin rights. Then open a new PowerShell window and run <code>python --version</code> again: say yes when it offers to install the latest Python and to add it to your PATH, the list of places Windows looks for commands. On a work laptop where the Store is blocked, ask IT for Python 3.9 or later.</li>
</ol>

<h2>Install</h2>
<p>With pip or uv. Either installs for your user account only, with no admin rights. New to this? Use pip: paste this into PowerShell.</p>
{{ cmd("cmd-install", "pip install trailsbi", "uv tool install trailsbi") }}
<p>If PowerShell then says <code>trailsbi</code> is not recognized, <a href="/support/#not-recognized">here is the one-minute fix</a>.</p>
<p>Or, with no install at all, download <code>trailsbi.pyz</code> from the <a href="{{ site.github }}/releases/latest">latest release</a> and run it with Python:</p>
{{ cmd("cmd-pyz", 'python trailsbi.pyz "D:\\Reports\\Sales"') }}
<p>Each release lists SHA-256 checksums in <code>SHA256SUMS.txt</code>; the <a href="/trust/">Trust page</a> shows how to check them.</p>

<h2>Run it</h2>
<p>In Power BI Desktop, save the report as a Power BI project (File, Save as, Power BI project). Then point TrailsBI at the project file or its folder:</p>
{{ cmd("cmd-run", 'trailsbi "D:\\Reports\\Sales\\Sales.pbip" --open') }}
<p>It writes one HTML page to the current folder and, with <code>--open</code>, opens it in your browser.</p>

<h2>Update</h2>
{{ cmd("cmd-update", "pip install -U trailsbi", "uv tool upgrade trailsbi", "Update with") }}

<p>Command not recognized after installing, or something else? See <a href="/support/">support</a>.</p>
