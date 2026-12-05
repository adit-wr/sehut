import { test } from "node:test";
import assert from "node:assert/strict";
import {
  cleanText,
  isValidUsername,
  isTanggalWajar,
  validatePassword,
} from "./security";

test("isValidUsername", () => {
  assert.equal(isValidUsername("adit_123"), true);
  assert.equal(isValidUsername("AB"), false); // huruf besar & terlalu pendek
  assert.equal(isValidUsername("admin"), false); // reserved
  assert.equal(isValidUsername("a".repeat(21)), false); // terlalu panjang
});

test("validatePassword", () => {
  assert.equal(validatePassword("rahasia123"), null);
  assert.ok(validatePassword("pendek"));
  assert.ok(validatePassword("a".repeat(73)));
  assert.ok(validatePassword("adit12345", "adit")); // mengandung username
});

test("cleanText membuang karakter kontrol dan membatasi panjang", () => {
  assert.equal(cleanText("  ayam\u0000goreng  "), "ayamgoreng");
  assert.equal(cleanText("abcdef", 3), "abc");
  assert.equal(cleanText("   "), null);
  assert.equal(cleanText(123 as unknown), null);
});

test("isTanggalWajar", () => {
  assert.equal(isTanggalWajar("2026-12-05"), true);
  assert.equal(isTanggalWajar("2026-02-30"), false);
  assert.equal(isTanggalWajar("1999-12-31"), false);
  assert.equal(isTanggalWajar("2999-01-01"), false); // masa depan
  assert.equal(isTanggalWajar("abc"), false);
});
