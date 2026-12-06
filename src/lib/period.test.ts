import { test } from "node:test";
import assert from "node:assert/strict";
import {
  akhirBulan,
  daftarBulan,
  labelBulan,
  seninDariTanggal,
} from "./period";

test("akhirBulan termasuk Februari kabisat", () => {
  assert.equal(akhirBulan("2026-12"), "2026-12-31");
  assert.equal(akhirBulan("2026-02"), "2026-02-28");
  assert.equal(akhirBulan("2028-02"), "2028-02-29"); // kabisat
  assert.equal(akhirBulan("2026-04"), "2026-04-30");
});

test("seninDariTanggal: Senin-Minggu dalam satu minggu", () => {
  // 6 Des 2026 = Minggu -> Senin 30 Nov 2026
  assert.equal(seninDariTanggal("2026-12-06"), "2026-11-30");
  // 5 Des 2026 = Sabtu -> Senin 30 Nov
  assert.equal(seninDariTanggal("2026-12-05"), "2026-11-30");
  // 7 Des 2026 = Senin
  assert.equal(seninDariTanggal("2026-12-07"), "2026-12-07");
  // lintas tahun: 1 Jan 2027 = Jumat -> Senin 28 Des 2026
  assert.equal(seninDariTanggal("2027-01-01"), "2026-12-28");
});

test("daftarBulan dari awal sampai akhir", () => {
  assert.deepEqual(daftarBulan("2026-11", "2027-02"), [
    "2026-11",
    "2026-12",
    "2027-01",
    "2027-02",
  ]);
  assert.deepEqual(daftarBulan("2026-12", "2026-12"), ["2026-12"]);
});

test("labelBulan bahasa Indonesia", () => {
  assert.equal(labelBulan("2026-12"), "Desember 2026");
});
