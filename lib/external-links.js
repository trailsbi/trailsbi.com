// Every link that leaves trailsbi.com opens in a new tab (the user, 9 Dec 2026). Runs on each built page
// (the externalLinks transform in eleventy.config.js): an <a> whose href is http(s) on another host gets
// target="_blank" and rel="noopener", added to any rel it has. A link that names its own target is left alone.
const OWN = /^https?:\/\/(www\.)?trailsbi\.com(\/|$)/i;

export function externalLinks(html) {
  return html.replace(/<a\b([^>]*)>/gi, (tag, attrs) => {
    const href = /\shref="([^"]*)"/i.exec(attrs)?.[1];
    if (!href || !/^https?:\/\//i.test(href) || OWN.test(href) || /\starget=/i.test(attrs)) return tag;
    const rel = /\srel="([^"]*)"/i.exec(attrs);
    const next = rel
      ? attrs.replace(rel[0], ` rel="${/\bnoopener\b/.test(rel[1]) ? rel[1] : `${rel[1]} noopener`}"`) + ' target="_blank"'
      : `${attrs} target="_blank" rel="noopener"`;
    return `<a${next}>`;
  });
}
