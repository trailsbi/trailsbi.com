// Builds the JSON-LD blocks for a page. Called from partials/head.njk as jsonldFor({...}).
const ORG = (site) => ({
  "@context": "https://schema.org",
  "@type": "Organization",
  name: site.name,
  url: site.url,
  logo: site.url + "/apple-touch-icon.png",
  email: site.email,
  sameAs: [site.github, site.youtube, site.pypi],
});

function person(author, site) {
  if (!author || !author.name) return { "@type": "Organization", name: site.name, url: site.url };
  return { "@type": "Person", name: author.name, ...(author.links?.length ? { sameAs: author.links } : {}) };
}

/**
 * @param {object} d  { kind, url, title, description, site, release, faq, breadcrumbs, updated, published, author, image, component }
 * @returns {object[]} JSON-LD objects
 */
export function jsonldFor(d) {
  const { site } = d;
  const url = site.url + d.url;
  const out = [];
  if (d.kind === "home") {
    out.push({
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: "TrailsBI",
      description: d.description,
      url: site.url + "/",
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Windows, Linux",
      softwareVersion: d.release?.version,
      downloadUrl: site.pypi,
      license: "https://www.apache.org/licenses/LICENSE-2.0",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    });
    out.push(ORG(site));
  }
  if (d.kind === "component" && d.component) {
    // One of the suite's tools, /lineage/, /scan/ or /diff/: free, like the suite itself.
    out.push({
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: d.component.name,
      description: d.component.description,
      url,
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Windows, Linux",
      softwareVersion: d.release?.version,
      downloadUrl: site.pypi,
      license: "https://www.apache.org/licenses/LICENSE-2.0",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      isPartOf: { "@type": "SoftwareApplication", name: "TrailsBI", url: site.url + "/" },
    });
  }
  if (d.kind === "article" || d.kind === "post") {
    out.push({
      "@context": "https://schema.org",
      "@type": d.kind === "post" ? "BlogPosting" : "TechArticle",
      headline: d.title,
      description: d.description,
      url,
      mainEntityOfPage: url,
      image: site.url + (d.image || "/og.jpg"),
      ...(d.published ? { datePublished: d.published } : {}),
      ...(d.updated ? { dateModified: d.updated } : {}),
      author: person(d.author, site),
      publisher: { "@type": "Organization", name: site.name, url: site.url },
    });
  }
  if (Array.isArray(d.faq) && d.faq.length) {
    out.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: d.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    });
  }
  if (d.url !== "/") {
    const crumbs = d.breadcrumbs?.length ? d.breadcrumbs : [{ name: d.title, url: d.url }];
    const list = [{ name: "Home", url: "/" }, ...crumbs];
    out.push({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: list.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: site.url + c.url })),
    });
  }
  return out;
}
