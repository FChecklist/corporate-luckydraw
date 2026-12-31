// New-work plan step 11: one mobile-number field (country code list, then the number).
import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Window } from "happy-dom";

const code = readFileSync(join(import.meta.dir, "../public/phonefield.js"), "utf8");
function page(html: string, loc?: string) {
  const win: any = new Window({ url: "http://localhost/" });
  win.document.body.innerHTML = html;
  win.fetch = async () => ({ ok: !!loc, text: async () => "fl=1\nloc=" + loc + "\n" });
  new Function("window", code)(win);
  win.PhoneField.scan();
  return win;
}
const box = (w: any) => w.document.getElementById("ph");
const list = (w: any) => w.document.querySelector("select[data-phonecc]");

test("India when the country is unknown, and the code is put in front of the number", () => {
  const w = page('<input id="ph">');
  expect(list(w).value).toBe("IN");
  box(w).value = "98765 43210";
  expect(w.PhoneField.value(box(w))).toBe("+91 98765 43210");
});

test("the visitor's country is preselected", async () => {
  const w = page('<input id="ph">', "GB");
  await new Promise((r) => setTimeout(r, 20));
  expect(list(w).value).toBe("GB");
  box(w).value = "07700 900123";
  expect(w.PhoneField.value(box(w))).toBe("+44 7700 900123");
});

test("a saved number, a number typed with +, and an empty box keep working", () => {
  const w = page('<input id="ph" value="+65 91234567">');
  expect(list(w).value).toBe("SG");
  expect(box(w).value).toBe("91234567");
  box(w).value = "+971 501234567";
  expect(w.PhoneField.value(box(w))).toBe("+971 501234567");
  box(w).value = "";
  expect(w.PhoneField.value(box(w))).toBe("");
});

test("a code typed without + is not added twice, and a short number stays short", () => {
  const w = page('<input id="ph">');
  const v = (typed: string, iso = "IN") => { list(w).value = iso; box(w).value = typed; return w.PhoneField.value(box(w)); };
  expect(v("919876543210")).toBe("+91 9876543210");
  expect(v("919876543210", "GB")).toBe("+91 9876543210");
  expect(v("447700900123", "GB")).toBe("+44 7700900123");
  expect(v("987654")).toBe("987654");
  expect(v("123456", "GB")).toBe("123456");
});

test("the co-host mobile box has the country list too", () => {
  const w = page('<input id="f-cp">');
  expect(list(w)).toBeTruthy();
});

test("Brazil area code 55 is kept, and a typed country code 55 is still not added twice", () => {
  const w = page('<input id="ph">');
  const v = (typed: string) => { list(w).value = "BR"; box(w).value = typed; return w.PhoneField.value(box(w)); };
  expect(v("55 91234 5678")).toBe("+55 55 91234 5678");
  expect(v("55 55 91234 5678")).toBe("+55 55912345678");
  expect(v("11 91234 5678")).toBe("+55 11 91234 5678");
});

test("a code typed without + is not doubled where numbers are short, and a national number that begins like its code still gets it", () => {
  const w = page('<input id="ph">');
  const v = (iso: string, typed: string) => { list(w).value = iso; box(w).value = typed; return w.PhoneField.value(box(w)); };
  expect(v("SG", "6591234567")).toBe("+65 91234567");
  expect(v("AE", "971501234567")).toBe("+971 501234567");
  expect(v("SG", "91234567")).toBe("+65 91234567");
  expect(v("IN", "9123456789")).toBe("+91 9123456789");
  expect(v("IT", "3931234567")).toBe("+39 3931234567");
});
