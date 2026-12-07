import { test } from "node:test";
import assert from "node:assert/strict";
import {
  hitungDurasiTidur,
  hitungNutrisiDariGram,
  hitungTargetNutrisi,
  hitungUmur,
  konversiKeGram,
  addDays,
  diffDays,
} from "./calc";

test("hitungUmur dari tanggal lahir", () => {
  const ref = new Date(2026, 11, 6); // 6 Des 2026
  assert.equal(hitungUmur("2000-12-06", ref), 26);
  assert.equal(hitungUmur("2000-12-07", ref), 25); // belum ulang tahun
  assert.equal(hitungUmur("invalid"), null);
  assert.equal(hitungUmur("2020-02-30", ref), null); // tanggal tidak ada
});

test("hitungDurasiTidur lintas hari", () => {
  // Jumat 23:00 -> Sabtu 05:00 = 6 jam
  assert.equal(hitungDurasiTidur("2026-12-04T23:00", "2026-12-05T05:00"), 360);
  // tidur siang 13:00 -> 14:00
  assert.equal(hitungDurasiTidur("2026-12-05T13:00", "2026-12-05T14:00"), 60);
  // bangun sebelum tidur
  assert.equal(hitungDurasiTidur("2026-12-05T05:00", "2026-12-04T23:00"), null);
  // lebih dari 24 jam
  assert.equal(hitungDurasiTidur("2026-12-04T23:00", "2026-12-06T05:00"), null);
});

test("hitungNutrisiDariGram", () => {
  const n = hitungNutrisiDariGram({
    gram: 200,
    kaloriPer100g: 130,
    proteinPer100g: 2.7,
    karboPer100g: 28.2,
    lemakPer100g: 0.3,
  });
  assert.equal(n.kalori, 260);
  assert.equal(n.protein, 5.4);
  assert.equal(n.karbo, 56.4);
});

test("konversiKeGram per satuan", () => {
  assert.deepEqual(konversiKeGram({ jumlah: 150, satuan: "GRAM" }), {
    gram: 150,
  });
  assert.deepEqual(
    konversiKeGram({ jumlah: 2, satuan: "PORSI", gramPerPorsi: 100 }),
    { gram: 200 }
  );
  assert.equal(
    konversiKeGram({ jumlah: 1, satuan: "BUTIR" }).gram,
    null
  ); // tanpa definisi butir
  assert.equal(konversiKeGram({ jumlah: 0, satuan: "GRAM" }).gram, null);
});

test("target nutrisi: surplus mempengaruhi kalori", () => {
  const base = {
    tinggiCm: 175,
    bbKg: 65,
    umur: 25,
    jenisKelamin: "L" as const,
    aktivitasLevel: "LATIHAN_4X" as const,
    goal: "BULKING" as const,
  };
  const maintain = hitungTargetNutrisi({ ...base, surplusKkal: 0 });
  const bulking = hitungTargetNutrisi({ ...base, surplusKkal: 300 });
  const cutting = hitungTargetNutrisi({ ...base, surplusKkal: -300 });
  assert.equal(bulking.targetKalori - maintain.targetKalori, 300);
  assert.equal(cutting.targetKalori - maintain.targetKalori, -300);
  assert.ok(maintain.tdee > 0);
});

test("addDays & diffDays", () => {
  assert.equal(addDays("2026-12-05", -5), "2026-11-30");
  assert.equal(addDays("2026-11-30", 6), "2026-12-06");
  assert.equal(diffDays("2026-11-30", "2026-12-05"), 5);
});
