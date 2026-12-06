import { test } from "node:test";
import assert from "node:assert/strict";
import { menuAktif, susunMenu, tujuanSetelahLogin } from "./nav";

test("menu admin ada di urutan terakhir (05)", () => {
  const base = ["dashboard", "log", "profil", "akun"];
  const menu = susunMenu(base, "admin");
  assert.deepEqual(menu, ["dashboard", "log", "profil", "akun", "admin"]);
  assert.equal(menu.indexOf("admin"), 4);
});

test("tanpa role admin, menu admin tidak muncul", () => {
  assert.deepEqual(susunMenu(["dashboard"], null), ["dashboard"]);
});

test("menu aktif juga pada sub-halaman", () => {
  assert.equal(menuAktif("/admin", "/admin"), true);
  assert.equal(menuAktif("/admin/user123", "/admin"), true);
  assert.equal(menuAktif("/dashboard", "/admin"), false);
  assert.equal(menuAktif("/logs", "/log"), false);
});

test("tujuan setelah login", () => {
  assert.equal(tujuanSetelahLogin({ isSuperAdmin: true }), "/superadmin");
  assert.equal(tujuanSetelahLogin({ hasProfile: true }), "/dashboard");
  assert.equal(tujuanSetelahLogin({}), "/onboarding");
});
