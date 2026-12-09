import { describe, expect, it, vi } from "vitest";

const { getDb } = vi.hoisted(() => ({ getDb: vi.fn() }));
vi.mock("./db", () => ({ getDb }));

import { requireOwnedProject } from "./projectDb";

describe("project ownership checks", () => {
  it("rejects a project that is not returned for the requesting user", async () => {
    const limit = vi.fn().mockResolvedValue([]);
    const where = vi.fn().mockReturnValue({ limit });
    const from = vi.fn().mockReturnValue({ where });
    getDb.mockResolvedValue({ select: vi.fn().mockReturnValue({ from }) });

    await expect(requireOwnedProject(99, 7)).rejects.toThrow("Project not found");
    expect(where).toHaveBeenCalledTimes(1);
  });
});
