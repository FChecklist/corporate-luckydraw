// The text INSIDE brochure.pdf must be the text of its print page: nothing clipped off the one A4 page, nothing from an older version.
// FALSIFIED BY: a footer pushed off the page (.page hides overflow, so the page count stays 1); an old PDF left in place.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";

const root = new URL("../../../", import.meta.url);

/** The text Chrome's PDF writer put on the page: each font's ToUnicode table applied to the glyph codes it draws. */
function pdfText(buf: Buffer): string {
  const raw = buf.toString("latin1"), objs = new Map<string, string>();
  for (const m of raw.matchAll(/(?:^|\n)(\d+) 0 obj\b([\s\S]*?)endobj/g)) objs.set(m[1]!, m[2]!);
  const stream = (body: string) => {
    const m = body.match(/stream\r?\n([\s\S]*?)\r?\n?endstream/);
    if (!m) return "";
    const data = Buffer.from(m[1]!, "latin1");
    return (body.includes("/FlateDecode") ? inflateSync(data) : data).toString("latin1");
  };
  const uni = (hex: string) => (hex.match(/.{4}/g) ?? []).map((h) => String.fromCharCode(parseInt(h, 16))).join("");
  const cmap = (src: string) => {
    const map = new Map<number, string>();
    for (const block of src.matchAll(/beginbfchar([\s\S]*?)endbfchar/g))
      for (const m of block[1]!.matchAll(/<(\w+)>\s*<(\w+)>/g)) map.set(parseInt(m[1]!, 16), uni(m[2]!));
    for (const block of src.matchAll(/beginbfrange([\s\S]*?)endbfrange/g))
      for (const m of block[1]!.matchAll(/<(\w+)>\s*<(\w+)>\s*<(\w+)>/g))
        for (let c = parseInt(m[1]!, 16), i = 0; c <= parseInt(m[2]!, 16); c++, i++) map.set(c, String.fromCharCode(parseInt(m[3]!, 16) + i));
    return map;
  };
  const fonts = new Map<string, { map: Map<number, string>; width: number }>();
  for (const body of objs.values())
    for (const dict of body.matchAll(/\/Font\s*<<([\s\S]*?)>>/g))
      for (const f of dict[1]!.matchAll(/\/(\w+)\s+(\d+) 0 R/g)) {
        const font = objs.get(f[2]!) ?? "", to = font.match(/\/ToUnicode\s+(\d+) 0 R/);
        if (to) fonts.set(f[1]!, { map: cmap(stream(objs.get(to[1]!) ?? "")), width: font.includes("/Type0") ? 4 : 2 });
      }
  let out = "";
  for (const body of objs.values()) {
    const s = stream(body);
    if (!/\bTf\b/.test(s)) continue;
    let font: { map: Map<number, string>; width: number } | undefined;
    for (const m of s.matchAll(/\/(\w+)\s+[\d.-]+\s+Tf|<([0-9A-Fa-f]*)>/g)) {
      if (m[1]) font = fonts.get(m[1]);
      else for (const code of m[2]!.match(new RegExp(`.{${font?.width ?? 4}}`, "g")) ?? []) out += font?.map.get(parseInt(code, 16)) ?? "";
    }
  }
  return out;
}

const ENTITIES: Record<string, string> = { "&rsquo;": "’", "&#8377;": "₹", "&#10003;": "✓", "&middot;": "·", "&copy;": "©", "&amp;": "&" };
const flat = (s: string) => s.normalize("NFKC").replace(/[’ʼ']/g, "'").replace(/\s+/g, "").toLowerCase();

describe("brochure.pdf holds the whole print page", () => {
  const html = readFileSync(new URL("apps/web/tools/brochure-print.html", root), "utf8");
  const pdf = flat(pdfText(readFileSync(new URL("apps/web/public/brochure.pdf", root))));
  const texts = html.slice(html.indexOf("<body")).replace(/<!--[\s\S]*?-->/g, "").split(/<[^>]*>/)
    .map((t) => t.replace(/&#?\w+;/g, (e) => ENTITIES[e] ?? e).trim()).filter((t) => t.length > 3);

  test("the footer, with the operator line, is in the PDF", () => {
    expect(pdf).toContain(flat("The software only is provided here; the organizer runs the game and gives the prizes."));
    expect(pdf).toContain(flat("Owned and operated by IT Services by Rajat Agarwal."));
  });
  test("every text of the print page is in the PDF (not clipped, not stale)", () => {
    expect(texts.length).toBeGreaterThan(30);
    expect(texts.filter((t) => !pdf.includes(flat(t)))).toEqual([]);
  });
});
