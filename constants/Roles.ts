// Roles allowed to sign in on this mobile app. Anything outside this list
// (e.g. "admin") is expected to use the web dashboard instead.
export const MOBILE_ALLOWED_ROLES = ["worker", "customer"] as const;

export type MobileAllowedRole = (typeof MOBILE_ALLOWED_ROLES)[number];

export function isRoleAllowedOnMobile(roleName: string | undefined | null) {
  return MOBILE_ALLOWED_ROLES.includes(roleName as MobileAllowedRole);
}