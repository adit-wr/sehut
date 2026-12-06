export function susunMenu<T>(base: T[], tambahan: T | null): T[] {
  return tambahan ? [...base, tambahan] : base;
}

export function menuAktif(pathname: string, href: string): boolean {
  return (
    pathname === href || (href !== "/" && pathname.startsWith(`${href}/`))
  );
}

export interface PostLoginUser {
  isSuperAdmin?: boolean;
  hasProfile?: boolean;
}

/** Halaman pertama setelah login. Admin biasa tetap ke dashboard. */
export function tujuanSetelahLogin(user: PostLoginUser): string {
  if (user.isSuperAdmin) return "/superadmin";
  if (user.hasProfile) return "/dashboard";
  return "/onboarding";
}
