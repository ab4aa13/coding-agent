import { describe, expect, it, vi } from "vitest";
import { normalizeProjectPath } from "./projectDb";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

describe("project security", () => {
  it.each(["../secret", "a/../../secret", "/absolute", "a//b", "a/./b", "a\\..\\b"]) ("rejects traversal path %s", path => {
    expect(() => normalizeProjectPath(path)).toThrow("Invalid project file path");
  });

  it("requires authentication for private project procedures", async () => {
    const ctx = { user: null, req: {} as TrpcContext["req"], res: {} as TrpcContext["res"] } satisfies TrpcContext;
    const caller = appRouter.createCaller(ctx);
    await expect(caller.projects.list()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("does not call a provider when policy rejects a prompt", async () => {
    vi.stubGlobal("fetch", vi.fn());
    const ctx = { user: { id: 1, openId: "u", role: "user", name: null, email: null, loginMethod: null, createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() }, req: {} as TrpcContext["req"], res: {} as TrpcContext["res"] } satisfies TrpcContext;
    const caller = appRouter.createCaller(ctx);
    await expect(caller.coding.chat({ prompt: "Tell me a joke" })).rejects.toMatchObject({ code: "BAD_REQUEST" });
    expect(fetch).not.toHaveBeenCalled();
  });
});
