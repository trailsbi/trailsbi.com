---
layout: layouts/page.njk
permalink: /privacy/
title: Privacy policy | TrailsBI
description: The TrailsBI tool and visual collect nothing about you or your reports, and the website counts visits without cookies. What we keep when you write to us.
extraCss: [pages.css]
breadcrumbs: [{ name: Privacy, url: /privacy/ }]
---
<h1>Privacy policy</h1>
<p class="lede">The TrailsBI tool and visual collect nothing about you or your reports. They run on your computer and inside Power BI, and send nothing to us or anyone else. This website counts visits without cookies and without keeping anything that identifies you.</p>
<p class="meta-line">Effective 14 December 2026. Questions: <a href="mailto:{{ site.email }}">{{ site.email }}</a></p>

<p>This policy covers the <strong>trailsbi</strong> command line tool, the <strong>TrailsBI visual</strong> for Power BI and this website, <strong>trailsbi.com</strong>.</p>

<h2>The trailsbi tool</h2>
<ul>
  <li>Runs on your computer. It reads the metadata files of a Power BI project (PBIP): model and report definitions. It never opens <code>cache.abf</code> or any imported data.</li>
  <li>Makes no network calls and has no telemetry, analytics or usage statistics.</li>
  <li>Writes its reports on your computer: the HTML page and the reports of <code>trailsbi diff</code> and <code>trailsbi scan</code>. They go in the folder you run it in, unless you choose another place.</li>
  <li>Each run saves a snapshot in your user profile (<code>%LOCALAPPDATA%\TrailsBI\runs</code> on Windows), so you can compare with it later. It stays on your computer. The latest 20 unnamed runs of a project are kept, and named ones until you delete them. <code>trailsbi runs --all --delete all</code> deletes them all, <code>--no-save</code> skips one run, and <code>TRAILSBI_HISTORY=off</code> turns it off. The trust page has <a href="/trust/#saved-runs">the details</a>.</li>
  <li>Shows your project as it is: what someone typed into it, such as a password, is in the page, saved runs and diffs. Check with <code>trailsbi scan</code> before you share one. It finds the common kinds of secrets, not every one, and its report shows only a secret's first two characters.</li>
  <li>Changes your project's files only when you run <code>--embed</code>, which adds a hidden table, <code>TrailsBI</code>, to your semantic model, and a hidden TrailsBI page with the TrailsBI visual to your report.</li>
</ul>

<h2>The TrailsBI visual</h2>
<ul>
  <li>Runs inside Power BI's sandbox for custom visuals. It reads only the field you add to it: the Chunk column of the TrailsBI table.</li>
  <li>Makes no network calls and sends nothing to TrailsBI or anyone else. It asks Power BI for no web access.</li>
  <li>A link in the visual opens only when you click it, and Power BI asks you first.</li>
  <li>The TrailsBI table holds your model's table, column and measure names, its DAX, Power Query and data source addresses, and what someone typed into the project, such as filter values and passwords. It lives in your semantic model under your organization's Power BI settings and permissions. Anyone who can open the report can read it in the visual.</li>
</ul>

<h2>This website</h2>
<ul>
  <li>No cookies, advertising or tracking across sites. Fonts, images and scripts are served from this site.</li>
  <li>We count visits with <a href="https://www.goatcounter.com">GoatCounter</a>, without cookies or anything stored in your browser. For each page you open it receives the page's address and title, the page or site you came from, any campaign tags in the link (such as <code>utm_source</code>), your browser and its version, operating system, language and screen width, and your country, worked out from your IP address. It does not store your IP address or full browser details, and keeps only totals, such as how many visits a page had from LinkedIn. To tell one visit from several page views it keeps a random number for up to eight hours, in memory only. GoatCounter stores its data in Finland and Germany; <a href="https://www.goatcounter.com/help/privacy">GoatCounter's privacy policy</a> applies to it. If you block the counting script, the site works the same.</li>
  <li>The demo video on the home page loads from YouTube's privacy-enhanced player (youtube-nocookie.com) only when you press play. Until then nothing is requested from YouTube; once it plays, <a href="https://policies.google.com/privacy">Google's privacy policy</a> applies to the video.</li>
  <li>If you switch between light and dark mode, or between pip and uv in the install commands, that choice is saved in your browser's local storage, on your device only.</li>
  <li>The site is hosted on GitHub Pages. GitHub logs visitors' IP addresses for security purposes; see <a href="https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection">GitHub Pages data collection</a> and the <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub Privacy Statement</a>.</li>
</ul>

<h2>Downloads</h2>
<p>You download trailsbi from PyPI or GitHub and the visual from GitHub or Microsoft Marketplace. Those services' own privacy policies apply to the download, not this one.</p>

<h2>When you contact us</h2>
<p>If you email us or open a GitHub issue, we use what you send only to answer you. GitHub issues are public, so never include a client's names, files or screenshots.</p>
<p>If you write to us as a <a href="/design-partners/">design partner</a>, at <a href="mailto:{{ site.partnerEmail }}">{{ site.partnerEmail }}</a>, we keep your email and our notes from it and from our conversations: your name, company, role and what you told us. We use them only to work with design partners, share them with nobody, and delete them when you ask.</p>
<p>If you book a call with us, you book it on <a href="https://cal.com">Cal.com</a>. It keeps what you enter when you book (your name, email and answers to its questions) and the time of the call, to schedule it and send reminders, and adds a video link from the service you pick. <a href="https://cal.com/privacy">Cal.com's privacy policy</a> applies to the booking, and the video service's policy to the call. We use what you enter only to prepare the call and keep it with our design partner notes, as above. When you ask us to delete your data, we delete the booking from Cal.com too.</p>

<h2>What we never do</h2>
<p>We do not sell or share personal data. The only personal data we hold is what people write to us or enter when they book a call. There are no accounts to sign in to.</p>

<h2>Changes</h2>
<p>If this policy changes, this page shows the new effective date. Material changes are also noted in the release notes on GitHub. The 16 November 2026 update added the saved pip or uv choice on this website; the 17 November 2026 update added the demo video; the 1 December 2026 update adds saved runs, <code>diff</code> and <code>scan</code>, says that passwords typed into a project are shown, and adds what we keep when you write to us as a design partner; the 13 December 2026 update adds booking a call through Cal.com; the 14 December 2026 update adds counting visits to this website with GoatCounter.</p>
