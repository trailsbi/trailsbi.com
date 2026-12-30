// A display headline's full stops sit right against their word (the design system's tb-stop, 30 Dec 2026):
// Plus Jakarta's full stop stands a little away from its word at display sizes, so in each h-title and h-h2
// headline, every "." that ends a sentence becomes <span class="tb-stop">.</span>, which pulls it in.
// Runs on each built page (the headlineStops transform in eleventy.config.js).
const HEADLINE = /<(h[1-3])(\s[^>]*\bclass="[^"]*\b(?:h-title|h-h2)\b[^"]*"[^>]*)>([\s\S]*?)<\/\1>/gi;

export function headlineStops(html) {
  return html.replace(HEADLINE, (whole, tag, attrs, inner) => {
    const text = inner.replace(/(<[^>]+>)|(\w)\.(?=\s|<|$)/g, (m, markup, letter) =>
      markup ? markup : `${letter}<span class="tb-stop">.</span>`);
    return `<${tag}${attrs}>${text}</${tag}>`;
  });
}
