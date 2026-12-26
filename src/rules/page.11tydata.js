// A rule's page: its title and description come from docs/rules/ in the tool's repository. It's dated by the
// release it was built from, as the docs pages are.
export default {
  jsonld: "article",
  eleventyComputed: {
    title: (d) => `${d.doc.title} | TrailsBI rules for Power BI`,
    question: (d) => d.doc.title,
    description: (d) => d.doc.description,
    updated: (d) => d.release.date,
    breadcrumbs: (d) => [{ name: "Docs", url: "/docs/" }, { name: "Rules", url: "/rules/" }, { name: d.doc.title, url: d.doc.url }],
  },
};
