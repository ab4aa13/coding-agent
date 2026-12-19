import { createRemoteJWKSet, decodeJwt, importPKCS8, jwtVerify, SignJWT } from "jose";
import type { Request } from "express";

export type OAuthProvider = "google" | "apple";

export type NormalizedProviderUser = {
  openId: `${OAuthProvider}:${string}`;
  sub: string;
  email: string | null;
  name: string | null;
  loginMethod: OAuthProvider;
};

type ProviderConfig =
  | { provider: "google"; clientId: string; clientSecret: string }
  | { provider: "apple"; clientId: string; teamId: string; keyId: string; privateKey: string };

const GOOGLE_AUTHORIZATION_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_USERINFO_URL = "https://openidconnect.googleapis.com/v1/userinfo";
const APPLE_AUTHORIZATION_URL = "https://appleid.apple.com/auth/authorize";
const APPLE_TOKEN_URL = "https://appleid.apple.com/auth/token";
const APPLE_JWKS_URL = "https://appleid.apple.com/auth/keys";
const APPLE_ISSUER = "https://appleid.apple.com";

const nonEmpty = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;

export function getProviderStatus(env: NodeJS.ProcessEnv = process.env) {
  return {
    google: nonEmpty(env.GOOGLE_CLIENT_ID) && nonEmpty(env.GOOGLE_CLIENT_SECRET),
    apple: nonEmpty(env.APPLE_CLIENT_ID) && nonEmpty(env.APPLE_TEAM_ID) && nonEmpty(env.APPLE_KEY_ID) && nonEmpty(env.APPLE_PRIVATE_KEY),
  };
}

function getConfig(provider: OAuthProvider, env: NodeJS.ProcessEnv = process.env): ProviderConfig | null {
  if (provider === "google" && getProviderStatus(env).google) {
    return { provider, clientId: env.GOOGLE_CLIENT_ID!.trim(), clientSecret: env.GOOGLE_CLIENT_SECRET!.trim() };
  }
  if (provider === "apple" && getProviderStatus(env).apple) {
    return {
      provider,
      clientId: env.APPLE_CLIENT_ID!.trim(),
      teamId: env.APPLE_TEAM_ID!.trim(),
      keyId: env.APPLE_KEY_ID!.trim(),
      privateKey: env.APPLE_PRIVATE_KEY!.replace(/\\n/g, "\n").trim(),
    };
  }
  return null;
}

export function providerSetupMessage(provider: OAuthProvider) {
  return `${provider === "google" ? "Google" : "Apple"} sign-in is not configured.`;
}

export function getProviderAuthorizationUrl(provider: OAuthProvider, redirectUri: string, state: string, env: NodeJS.ProcessEnv = process.env): string {
  const config = getConfig(provider, env);
  if (!config) throw new Error(providerSetupMessage(provider));
  const url = new URL(provider === "google" ? GOOGLE_AUTHORIZATION_URL : APPLE_AUTHORIZATION_URL);
  url.searchParams.set("client_id", config.clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("state", state);
  if (provider === "google") {
    url.searchParams.set("scope", "openid email profile");
    url.searchParams.set("access_type", "online");
  } else {
    url.searchParams.set("scope", "name email");
    url.searchParams.set("response_mode", "form_post");
    url.searchParams.set("nonce", JSON.parse(Buffer.from(state, "base64").toString("utf8")).nonce);
  }
  return url.toString();
}

async function postForm(url: string, values: Record<string, string>, fetchImpl: typeof fetch): Promise<Record<string, unknown>> {
  const response = await fetchImpl(url, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
    body: new URLSearchParams(values),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error("OAuth provider token exchange failed");
  return data as Record<string, unknown>;
}

async function createAppleClientSecret(config: Extract<ProviderConfig, { provider: "apple" }>): Promise<string> {
  const key = await importPKCS8(config.privateKey, "ES256");
  return new SignJWT({})
    .setProtectedHeader({ alg: "ES256", kid: config.keyId })
    .setIssuer(config.teamId)
    .setSubject(config.clientId)
    .setAudience(APPLE_ISSUER)
    .setIssuedAt()
    .setExpirationTime("180d")
    .sign(key);
}

export async function exchangeProviderCode(provider: OAuthProvider, code: string, redirectUri: string, state: string, fetchImpl: typeof fetch = fetch, env: NodeJS.ProcessEnv = process.env) {
  const config = getConfig(provider, env);
  if (!config) throw new Error(providerSetupMessage(provider));
  if (config.provider === "google") {
    const token = await postForm(GOOGLE_TOKEN_URL, { code, client_id: config.clientId, client_secret: config.clientSecret, redirect_uri: redirectUri, grant_type: "authorization_code" }, fetchImpl);
    const accessToken = token.access_token;
    if (!nonEmpty(accessToken)) throw new Error("OAuth provider token exchange failed");
    const userResponse = await fetchImpl(GOOGLE_USERINFO_URL, { headers: { authorization: `Bearer ${accessToken}` } });
    if (!userResponse.ok) throw new Error("OAuth provider user info request failed");
    return normalizeGoogleUser(await userResponse.json());
  }
  const clientSecret = await createAppleClientSecret(config);
  const token = await postForm(APPLE_TOKEN_URL, { code, client_id: config.clientId, client_secret: clientSecret, redirect_uri: redirectUri, grant_type: "authorization_code" }, fetchImpl);
  if (!nonEmpty(token.id_token)) throw new Error("OAuth provider token exchange failed");
  const claims = await verifyAppleIdToken(token.id_token, config.clientId);
  const statePayload = JSON.parse(Buffer.from(state, "base64").toString("utf8")) as { nonce?: unknown };
  if (!nonEmpty(claims.nonce) || claims.nonce !== statePayload.nonce) throw new Error("OAuth provider nonce validation failed");
  return normalizeAppleUser(claims, undefined);
}

export async function verifyAppleIdToken(idToken: string, audience: string) {
  const jwks = createRemoteJWKSet(new URL(APPLE_JWKS_URL));
  const { payload } = await jwtVerify(idToken, jwks, { issuer: APPLE_ISSUER, audience, algorithms: ["RS256"] });
  return payload;
}

export function decodeAppleUserField(value: unknown): { name?: string } | undefined {
  if (typeof value !== "string") return undefined;
  try {
    const parsed = JSON.parse(value) as unknown;
    if (parsed && typeof parsed === "object" && typeof (parsed as { name?: unknown }).name === "string") return { name: (parsed as { name: string }).name };
  } catch { /* malformed optional Apple profile field */ }
  return undefined;
}

export function normalizeGoogleUser(value: unknown): NormalizedProviderUser {
  const input = value as { sub?: unknown; email?: unknown; name?: unknown } | null;
  if (!nonEmpty(input?.sub)) throw new Error("OAuth provider user info is missing an id");
  return { openId: `google:${input.sub.trim()}`, sub: input.sub.trim(), email: nonEmpty(input.email) ? input.email.trim() : null, name: nonEmpty(input.name) ? input.name.trim() : null, loginMethod: "google" };
}

export function normalizeAppleUser(value: unknown, profile?: { name?: string }): NormalizedProviderUser {
  const input = value as { sub?: unknown; email?: unknown; name?: unknown } | null;
  if (!nonEmpty(input?.sub)) throw new Error("OAuth provider identity is missing an id");
  const name = nonEmpty(input.name) ? input.name.trim() : nonEmpty(profile?.name) ? profile!.name!.trim() : null;
  return { openId: `apple:${input.sub.trim()}`, sub: input.sub.trim(), email: nonEmpty(input.email) ? input.email.trim() : null, name, loginMethod: "apple" };
}

export function getPublicOrigin(req: Request) {
  const forwardedProto = req.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const protocol = forwardedProto === "https" || forwardedProto === "http" ? forwardedProto : req.protocol;
  const forwardedHost = req.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = forwardedHost || req.get("host");
  return `${protocol}://${host}`;
}

export function getRedirectUri(req: Request, provider: OAuthProvider) {
  const origin = getPublicOrigin(req);
  return `${origin}/api/oauth/${provider}/callback`;
}

export function decodeUnverifiedJwt(idToken: string) {
  return decodeJwt(idToken);
}
