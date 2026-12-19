import { afterEach, describe, expect, it, vi } from "vitest";
import { encodeOAuthState } from "../shared/const";
import { validateOAuthState } from "./_core/oauth";
import { getProviderAuthorizationUrl, getProviderStatus, normalizeAppleUser, normalizeGoogleUser, providerSetupMessage } from "./_core/oauthProviders";

function requestWithCookie(cookie: string) {
  return { headers: { cookie }, query: {}, protocol: "https", get: () => "app.example" } as never;
}

function forwardedRequestWithCookie(cookie: string) {
  return {
    headers: { cookie },
    query: {},
    protocol: "http",
    get: (header: string) => header === "x-forwarded-proto" ? "https" : header === "x-forwarded-host" ? "preview.example" : "internal:3000",
  } as never;
}

afterEach(() => vi.unstubAllEnvs());

describe("provider OAuth helpers", () => {
  it("accepts only the nonce bound to the browser cookie", () => {
    const state = encodeOAuthState({ redirectUri: "https://app.example/api/oauth/google/callback", nonce: "nonce-a" });
    expect(validateOAuthState(requestWithCookie("__Host-oauth_state=nonce-a"), state, "google")).toBe(true);
    expect(validateOAuthState(requestWithCookie("__Host-oauth_state=nonce-b"), state, "google")).toBe(false);
    expect(validateOAuthState(requestWithCookie(""), state, "google")).toBe(false);
    expect(validateOAuthState(requestWithCookie("__Host-oauth_state=nonce-a"), "not-valid-state", "google")).toBe(false);
  });

  it("uses the public forwarded origin for the Manus callback", () => {
    const state = encodeOAuthState({ redirectUri: "https://preview.example/api/oauth/callback", nonce: "nonce-a" });
    expect(validateOAuthState(forwardedRequestWithCookie("__Host-oauth_state=nonce-a"), state)).toBe(true);
  });

  it("reports provider availability without exposing credentials", () => {
    const status = getProviderStatus({ GOOGLE_CLIENT_ID: "google-id", GOOGLE_CLIENT_SECRET: "", APPLE_CLIENT_ID: "", APPLE_TEAM_ID: "", APPLE_KEY_ID: "", APPLE_PRIVATE_KEY: "" });
    expect(status).toEqual({ google: false, apple: false });
    expect(JSON.stringify(status)).not.toContain("google-id");
    expect(() => getProviderAuthorizationUrl("google", "https://app.example/api/oauth/google/callback", "state", { GOOGLE_CLIENT_ID: "", GOOGLE_CLIENT_SECRET: "" })).toThrow(providerSetupMessage("google"));
    expect(() => getProviderAuthorizationUrl("apple", "https://app.example/api/oauth/apple/callback", "state", {})).toThrow(providerSetupMessage("apple"));
  });

  it("normalizes stable prefixed identities and provider login methods", () => {
    expect(normalizeGoogleUser({ sub: "g-sub", email: "g@example.com", name: "Google User" })).toEqual({ openId: "google:g-sub", sub: "g-sub", email: "g@example.com", name: "Google User", loginMethod: "google" });
    expect(normalizeAppleUser({ sub: "a-sub", email: "a@example.com" }, { name: "Apple User" })).toEqual({ openId: "apple:a-sub", sub: "a-sub", email: "a@example.com", name: "Apple User", loginMethod: "apple" });
    expect(() => normalizeGoogleUser({ email: "missing-sub@example.com" })).toThrow("missing an id");
  });
});
