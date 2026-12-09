// Screenshots 1200 px wide or more get the 800 px copy that tools/phone-images.py writes beside them
// (name-800.jpg) as a choice in srcset, so a phone downloads a third of the bytes.
import { existsSync } from "node:fs";

const SIZES = "(min-width: 1200px) 1100px, 100vw";

export function phoneImages(html, srcDir) {
  return html.replace(/<img\b[^>]*>/g, (tag) => {
    const src = tag.match(/\ssrc="(\/[^"]+\.jpg)"/)?.[1];
    const width = Number(tag.match(/\swidth="(\d+)"/)?.[1]);
    if (!src || width < 1200 || /\ssrcset=/.test(tag)) return tag;
    const small = src.replace(/\.jpg$/, "-800.jpg");
    if (!existsSync(srcDir + small)) return tag;
    return tag.replace(/(\ssrc="[^"]+")/, `$1 srcset="${small} 800w, ${src} ${width}w" sizes="${SIZES}"`);
  });
}
