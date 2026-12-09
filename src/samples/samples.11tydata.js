// Data for every sample page (sample.njk for Lineage, sample-scan.njk, sample-diff.njk; the user, 9 Dec 2026):
// title, description and breadcrumbs from that page's sample and tool. The samples index has no `s`.
const NAME = { scan: "Scan", lineage: "Lineage", diff: "Diff" };
const ABOUT = {
  scan: (t) => `TrailsBI Scan on Microsoft's ${t} sample with made-up secrets planted: the passwords, keys and typed rows it finds.`,
  diff: (t) => `TrailsBI Diff on Microsoft's ${t} sample: what a renamed column, a rewritten measure and a removed one break.`,
};
export default {
  eleventyComputed: {
    title: (d) => (d.s ? `${d.s.title} sample in TrailsBI ${NAME[d.tool]}` : d.title),
    description: (d) => (d.s ? (ABOUT[d.tool]?.(d.s.title) ?? (d.s.description || d.s.summary)) : d.description),
    breadcrumbs: (d) => {
      if (!d.s) return d.breadcrumbs;
      return [{ name: "Samples", url: "/samples/" }, { name: `${d.s.title}: ${NAME[d.tool]}`, url: d.page.url }];
    },
  },
};
