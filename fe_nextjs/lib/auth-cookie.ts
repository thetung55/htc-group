/**
 * The "auth-token" cookie only tells proxy.ts that someone is signed in (it guards /admin);
 * API calls use the access token from the auth store.
 */
export function setAuthCookie(accessToken: string) {
  document.cookie = `auth-token=${accessToken}; path=/; max-age=${60 * 60 * 24 * 7}; samesite=lax`;
}

export function clearAuthCookie() {
  document.cookie = "auth-token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
}
