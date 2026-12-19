import { COOKIE_NAME, ONE_YEAR_MS, OAUTH_STATE_COOKIE, decodeOAuthState, encodeOAuthState } from "@shared/const";
import { parse as parseCookieHeader } from "cookie";
import type { Express, Request, Response } from "express";
import { randomUUID } from "node:crypto";
import * as db from "../db";
import { getSessionCookieOptions } from "./cookies";
import { sdk } from "./sdk";
import { decodeAppleUserField, exchangeProviderCode, getProviderAuthorizationUrl, getProviderStatus, getPublicOrigin, getRedirectUri, normalizeAppleUser, providerSetupMessage, type OAuthProvider } from "./oauthProviders";

function getQueryParam(req: Request, key: string): string | undefined {
  const value = req.query[key];
  return typeof value === "string" ? value : undefined;
}

function getCallbackParam(req: Request, key: string): string | undefined {
  const bodyValue = req.body?.[key];
  if (typeof bodyValue === "string") return bodyValue;
  return getQueryParam(req, key);
}

function stateCookieOptions() {
  return { httpOnly: true, path: "/", sameSite: "none" as const, secure: true, maxAge: 600_000 };
}

export function validateOAuthState(req: Request, state: string, provider?: OAuthProvider) {
  const { nonce, redirectUri } = decodeOAuthState(state);
  const expectedNonce = parseCookieHeader(req.headers.cookie ?? "")[OAUTH_STATE_COOKIE];
  const validRedirect = provider ? redirectUri === getRedirectUri(req, provider) : redirectUri === `${getPublicOrigin(req)}/api/oauth/callback`;
  return Boolean(nonce && expectedNonce && nonce === expectedNonce && validRedirect);
}

async function finishLogin(req: Request, res: Response, user: { openId: string; name: string | null; email: string | null; loginMethod: string }) {
  await db.upsertUser({ openId: user.openId, name: user.name, email: user.email, loginMethod: user.loginMethod, lastSignedIn: new Date() });
  const sessionToken = await sdk.createSessionToken(user.openId, { name: user.name || "", expiresInMs: ONE_YEAR_MS });
  res.cookie(COOKIE_NAME, sessionToken, { ...getSessionCookieOptions(req), maxAge: ONE_YEAR_MS });
  res.redirect(302, "/");
}

function registerProviderRoutes(app: Express, provider: OAuthProvider) {
  const startPath = `/api/oauth/${provider}/start`;
  const callbackPath = `/api/oauth/${provider}/callback`;

  app.get(startPath, (req: Request, res: Response) => {
    try {
      const nonce = randomUUID();
      const redirectUri = getRedirectUri(req, provider);
      const state = encodeOAuthState({ redirectUri, nonce });
      const authorizationUrl = getProviderAuthorizationUrl(provider, redirectUri, state);
      res.cookie(OAUTH_STATE_COOKIE, nonce, stateCookieOptions());
      res.redirect(302, authorizationUrl);
    } catch (error) {
      if (error instanceof Error && error.message === providerSetupMessage(provider)) {
        res.status(503).json({ error: error.message });
        return;
      }
      console.error(`[OAuth:${provider}] Start failed`, error instanceof Error ? error.message : "unknown error");
      res.status(500).json({ error: "Unable to start sign-in." });
    }
  });

  const callback = async (req: Request, res: Response) => {
    const code = getCallbackParam(req, "code");
    const state = getCallbackParam(req, "state");
    if (!code || !state) {
      res.status(400).json({ error: "code and state are required" });
      return;
    }
    if (!validateOAuthState(req, state, provider)) {
      res.status(403).json({ error: "invalid oauth state" });
      return;
    }
    res.clearCookie(OAUTH_STATE_COOKIE, { path: "/", secure: true, sameSite: "none" });
    try {
      const user = await exchangeProviderCode(provider, code, getRedirectUri(req, provider), state);
      const appleProfile = provider === "apple" ? decodeAppleUserField(getCallbackParam(req, "user")) : undefined;
      const normalized = provider === "apple" ? normalizeAppleUser({ sub: user.sub, email: user.email, name: user.name }, appleProfile) : user;
      await finishLogin(req, res, normalized);
    } catch (error) {
      console.error(`[OAuth:${provider}] Callback failed`, error instanceof Error ? error.message : "unknown error");
      res.status(500).json({ error: "OAuth callback failed" });
    }
  };

  app.get(callbackPath, callback);
  if (provider === "apple") app.post(callbackPath, callback);
}

export function registerOAuthRoutes(app: Express) {
  app.get("/api/oauth/providers", (_req: Request, res: Response) => res.json(getProviderStatus()));
  registerProviderRoutes(app, "google");
  registerProviderRoutes(app, "apple");

  app.get("/api/oauth/callback", async (req: Request, res: Response) => {
    const code = getQueryParam(req, "code");
    const state = getQueryParam(req, "state");
    if (!code || !state) {
      res.status(400).json({ error: "code and state are required" });
      return;
    }
    if (!validateOAuthState(req, state)) {
      res.status(403).json({ error: "invalid oauth state" });
      return;
    }
    res.clearCookie(OAUTH_STATE_COOKIE, { path: "/", secure: true, sameSite: "none" });
    try {
      const tokenResponse = await sdk.exchangeCodeForToken(code, state);
      const userInfo = await sdk.getUserInfo(tokenResponse.accessToken);
      if (!userInfo.openId) {
        res.status(400).json({ error: "openId missing from user info" });
        return;
      }
      await finishLogin(req, res, { openId: userInfo.openId, name: userInfo.name || null, email: userInfo.email ?? null, loginMethod: userInfo.loginMethod ?? userInfo.platform ?? "manus" });
    } catch (error) {
      console.error("[OAuth] Callback failed", error instanceof Error ? error.message : "unknown error");
      res.status(500).json({ error: "OAuth callback failed" });
    }
  });
}
