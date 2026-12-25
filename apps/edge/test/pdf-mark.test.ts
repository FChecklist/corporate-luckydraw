// Owner ruling (2 Dec 2026): the Devanagari mark is on page 1 of every PDF, and on page 1 only.
import { describe, expect, test } from "bun:test";
import { PdfDoc } from "../src/pdf";
import { pdfMark } from "../src/pdf-mark";

describe("PDF mark", () => {
  test("a two page file carries the mark once", () => {
    const d = new PdfDoc();
    d.para("one"); d.newPage(); d.para("two");
    const text = new TextDecoder("latin1").decode(d.build());
    expect(text.split(pdfMark(d.W, d.H)).length - 1).toBe(1);
    expect(text).toContain("/Count 2");
  });
});
