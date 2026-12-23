// Cache safety for returning visitors (31 Oct 2026). Without this a browser that has an old script cached (Cloudflare Pages gives a plain asset 4 hours) runs it against new HTML after a release and the page breaks.
// 1. versionRefs: every local script and stylesheet reference in every shipped HTML page gets ?v=<commit>, so a new release means new addresses.
// 2. REG-S1472 (1.6.11, 23 Dec 2026): the same for every local picture a page names (favicons, the touch icon, logos, <img>). Before this the icons kept a fixed ?v=3 (or none:
//    /favicon.svg, /favicon.ico), so when the art changed a returning browser could keep showing the old icon for up to 4 hours. Now new art in a release means new addresses too.
// Why the address and not a header: on the custom domain the zone setting Browser Cache TTL (4 hours) replaces a no-cache header, so only a new address is safe (verified 31 Oct 2026: *.pages.dev answered no-cache, the custom domain max-age=14400 for the same file).
// The service worker (zsw.js) keys its cache by the path alone, so the ?v= never stops a saved file from being found offline.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const REF = /(<script\b[^>]*?\bsrc=|<link\b[^>]*?\bhref=)"(\/[^"?#]+\.(?:js|css))(\?[^"#]*)?"/g;
// pictures: a <link href> (icons) or an <img src> on this site ("/..." but not "//other-site")
const IMG = /(<link\b[^>]*?\bhref=|<img\b[^>]*?\bsrc=)"(\/(?!\/)[^"?#]+\.(?:png|svg|ico|webp|jpe?g|gif))(\?[^"#]*)?"/gi;

export function versionRefs(outDir, commit) {
  if (!/^[0-9a-f]{7,40}$/.test(commit)) throw new Error("cache-bust: the commit is not a hex id: " + commit);
  let n = 0;
  // keeps any other query part, drops an old v=, adds v=<commit>
  const stamp = (_m, pre, path, q) => {
    n++;
    const params = (q || "").replace(/^\?/, "").split("&").filter((p) => p && !/^v=/.test(p));
    params.push("v=" + commit);
    return `${pre}"${path}?${params.join("&")}"`;
  };
  for (const f of walk(outDir).filter((x) => x.endsWith(".html"))) {
    const s = readFileSync(f, "utf8");
    const t = s.replace(REF, stamp).replace(IMG, stamp);
    if (t !== s) writeFileSync(f, t);
  }
  return n;
}
