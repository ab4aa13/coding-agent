import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { checkCodingPolicy } from "./codingPolicy";
import { invokeAutomaticCodingLLM } from "./codingProvider";

afterEach(() => vi.unstubAllEnvs());

describe("coding policy", () => {
  it("allows software-development prompts", () => expect(checkCodingPolicy("Fix this TypeScript function's null handling")).toEqual({ allowed: true }));
  it("rejects non-coding prompts", () => expect(checkCodingPolicy("What is the weather today?")).toMatchObject({ allowed: false }));
});

describe("automatic coding provider", () => {
  beforeEach(() => vi.stubEnv("GONKA_API_KEY", ""));

  it("uses the configured Gonkabroker route with a server-side model identifier", async () => {
    vi.stubEnv("GONKA_API_KEY", "gonka-secret");
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ choices: [{ message: { content: "done" } }] }), { status: 200 }));
    await expect(invokeAutomaticCodingLLM([{ role: "user", content: "Fix this code" }], fetchMock)).resolves.toBe("done");
    expect(fetchMock).toHaveBeenCalledWith("https://proxy.gonkabroker.com/v1/chat/completions", expect.objectContaining({ headers: expect.objectContaining({ authorization: "Bearer gonka-secret" }) }));
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(body.model).toBe("deepseek-ai/DeepSeek-V4-Flash-0731");
    expect(body.reasoning_effort).toBe("none");
  });

  it("uses the Manus endpoint and omits model", async () => {
    vi.stubEnv("MANUS_API_URL", "https://api.example/");
    vi.stubEnv("MANUS_API_KEY", "secret-test-key");
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ choices: [{ message: { content: "done" } }] }), { status: 200 }));
    await expect(invokeAutomaticCodingLLM([{ role: "user", content: "Fix this code" }], fetchMock)).resolves.toBe("done");
    expect(fetchMock).toHaveBeenCalledWith("https://api.example/v1/chat/completions", expect.objectContaining({ method: "POST", headers: expect.objectContaining({ authorization: "Bearer secret-test-key" }) }));
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(body).not.toHaveProperty("model");
  });

  it("includes a server-side model for each external provider", async () => {
    vi.stubEnv("OPENROUTER_API_KEY", "openrouter-secret");
    vi.stubEnv("GEMINI_API_KEY", "gemini-secret");
    vi.stubEnv("GROQ_API_KEY", "groq-secret");
    vi.stubEnv("CEREBRAS_API_KEY", "cerebras-secret");
    vi.stubEnv("MANUS_API_URL", "https://manus.example");
    vi.stubEnv("MANUS_API_KEY", "manus-secret");
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response("", { status: 503 }))
      .mockResolvedValueOnce(new Response("", { status: 503 }))
      .mockResolvedValueOnce(new Response("", { status: 503 }))
      .mockResolvedValueOnce(new Response("", { status: 503 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ choices: [{ message: { content: "done" } }] }), { status: 200 }));

    await expect(invokeAutomaticCodingLLM([{ role: "user", content: "Fix this code" }], fetchMock)).resolves.toBe("done");
    expect(fetchMock).toHaveBeenCalledTimes(5);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body as string).model).toBe("openrouter/free");
    expect(JSON.parse(fetchMock.mock.calls[1][1].body as string).model).toBe("gemini-2.0-flash");
    expect(JSON.parse(fetchMock.mock.calls[2][1].body as string).model).toBe("llama-3.3-70b-versatile");
    expect(JSON.parse(fetchMock.mock.calls[3][1].body as string).model).toBe("llama-3.3-70b");
    expect(JSON.parse(fetchMock.mock.calls[4][1].body as string)).not.toHaveProperty("model");
  });

  it("uses only configured keys and preserves external-before-Manus order", async () => {
    vi.stubEnv("GEMINI_API_KEY", "gemini-secret");
    vi.stubEnv("CEREBRAS_API_KEY", "cerebras-secret");
    vi.stubEnv("MANUS_API_URL", "https://manus.example");
    vi.stubEnv("MANUS_API_KEY", "manus-secret");
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response("", { status: 503 }))
      .mockResolvedValueOnce(new Response("", { status: 503 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ choices: [{ message: { content: "manus" } }] }), { status: 200 }));

    await expect(invokeAutomaticCodingLLM([{ role: "user", content: "Fix this code" }], fetchMock)).resolves.toBe("manus");
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
      "https://api.cerebras.ai/v1/chat/completions",
      "https://manus.example/v1/chat/completions",
    ]);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body as string).model).toBe("gemini-2.0-flash");
    expect(JSON.parse(fetchMock.mock.calls[1][1].body as string).model).toBe("llama-3.3-70b");
    expect(JSON.parse(fetchMock.mock.calls[2][1].body as string)).not.toHaveProperty("model");
  });

  it("falls back on transient failures but does not spin on auth errors", async () => {
    vi.stubEnv("OPENROUTER_API_KEY", "openrouter-secret");
    vi.stubEnv("GEMINI_API_KEY", "gemini-secret");
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response("", { status: 401 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ choices: [{ message: { content: "should-not-run" } }] }), { status: 200 }));

    const result = invokeAutomaticCodingLLM([{ role: "user", content: "Fix this code" }], fetchMock);
    await expect(result).rejects.toMatchObject({ code: "auth" });
    await expect(result).rejects.not.toThrow("openrouter-secret");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("normalizes upstream failures without exposing provider details", async () => {
    vi.stubEnv("OPENROUTER_API_KEY", "openrouter-secret");
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: "openrouter/free provider failure" }), { status: 400 }));

    await expect(invokeAutomaticCodingLLM([{ role: "user", content: "Fix this code" }], fetchMock))
      .rejects.toMatchObject({ code: "upstream" });
    await expect(invokeAutomaticCodingLLM([{ role: "user", content: "Fix this code" }], fetchMock))
      .rejects.not.toThrow(/openrouter\/free|openrouter-secret/);
  });

  it("returns a safe configuration error when no keys exist", async () => {
    vi.stubEnv("OPENROUTER_API_KEY", "");
    vi.stubEnv("GEMINI_API_KEY", "");
    vi.stubEnv("GROQ_API_KEY", "");
    vi.stubEnv("CEREBRAS_API_KEY", "");
    vi.stubEnv("MANUS_API_URL", "");
    vi.stubEnv("MANUS_API_KEY", "");
    const fetchMock = vi.fn();
    await expect(invokeAutomaticCodingLLM([{ role: "user", content: "Fix this code" }], fetchMock))
      .rejects.toMatchObject({ code: "configuration" });
    await expect(invokeAutomaticCodingLLM([{ role: "user", content: "Fix this code" }], fetchMock))
      .rejects.not.toThrow(/secret|key/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
