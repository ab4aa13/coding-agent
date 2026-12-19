import { ENV } from "./_core/env";
import type { Message } from "./_core/llm";

export class CodingProviderError extends Error {
  constructor(public readonly code: "configuration" | "auth" | "quota" | "timeout" | "transient" | "upstream", message: string) {
    super(message);
    this.name = "CodingProviderError";
  }
}

const REQUEST_TIMEOUT_MS = 30_000;

type ProviderCode = "gonka" | "openrouter" | "gemini" | "groq" | "cerebras" | "manus";
type ExternalProviderCode = Exclude<ProviderCode, "manus">;
type ProviderConfig =
  | { code: ExternalProviderCode; url: string; apiKey: string; model?: string }
  | { code: "manus"; url: string; apiKey: string };

// Provider defaults stay server-side. Free-tier availability and quotas vary by account
// and region; this does not imply unlimited free service.
const PROVIDER_DEFAULT_MODELS: Record<ExternalProviderCode, string> = {
  gonka: "deepseek-ai/DeepSeek-V4-Flash-0731",
  openrouter: "openrouter/free",
  gemini: "gemini-2.0-flash",
  groq: "llama-3.3-70b-versatile",
  cerebras: "llama-3.3-70b",
};

const EXTERNAL_PROVIDERS: Array<{ code: Exclude<ProviderCode, "manus">; url: string; keyEnv: string }> = [
  { code: "gonka", url: "https://proxy.gonkabroker.com/v1/chat/completions", keyEnv: "GONKA_API_KEY" },
  { code: "openrouter", url: "https://openrouter.ai/api/v1/chat/completions", keyEnv: "OPENROUTER_API_KEY" },
  { code: "gemini", url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", keyEnv: "GEMINI_API_KEY" },
  { code: "groq", url: "https://api.groq.com/openai/v1/chat/completions", keyEnv: "GROQ_API_KEY" },
  { code: "cerebras", url: "https://api.cerebras.ai/v1/chat/completions", keyEnv: "CEREBRAS_API_KEY" },
];

function configuredProviders(): ProviderConfig[] {
  const external: ProviderConfig[] = EXTERNAL_PROVIDERS.flatMap(provider => {
    const apiKey = process.env[provider.keyEnv]?.trim() ?? "";
    const model = PROVIDER_DEFAULT_MODELS[provider.code];
    return apiKey ? [{ code: provider.code, url: provider.url, apiKey, ...(model ? { model } : {}) }] : [];
  });

  const manusUrl = ENV.forgeApiUrl.trim().replace(/\/$/, "");
  if (manusUrl && ENV.forgeApiKey) {
    external.push({ code: "manus", url: `${manusUrl}/v1/chat/completions`, apiKey: ENV.forgeApiKey });
  }
  return external;
}

function classifyStatus(status: number): CodingProviderError["code"] {
  if (status === 401 || status === 403) return "auth";
  if (status === 402 || status === 429) return "quota";
  if (status === 408) return "timeout";
  if (status >= 500) return "transient";
  return "upstream";
}

function safeMessage(code: CodingProviderError["code"]): string {
  switch (code) {
    case "auth": return "The coding provider credentials were rejected or disabled.";
    case "quota": return "The coding provider quota is unavailable.";
    case "timeout": return "The coding provider timed out.";
    case "transient": return "The coding provider is temporarily unavailable.";
    case "configuration": return "The coding provider is not configured.";
    default: return "The coding provider returned an error.";
  }
}

function canFallback(error: CodingProviderError): boolean {
  return error.code === "timeout" || error.code === "transient" || error.code === "quota";
}

async function invokeProvider(provider: ProviderConfig, messages: Message[], fetchImpl: typeof fetch): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetchImpl(provider.url, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${provider.apiKey}` },
      body: JSON.stringify({
        ...(provider.code === "manus" || !provider.model ? {} : { model: provider.model }),
        ...(provider.code === "gonka" ? { reasoning_effort: "none" } : {}),
        messages: messages.map(message => ({ role: message.role, content: message.content })),
      }),
      signal: controller.signal,
    });
    if (!response.ok) {
      try { await response.body?.cancel(); } catch { /* best effort */ }
      const code = classifyStatus(response.status);
      throw new CodingProviderError(code, safeMessage(code));
    }
    const body = await response.json() as { choices?: Array<{ message?: { content?: string | Array<{ type: string; text?: string }> } }> };
    const content = body.choices?.[0]?.message?.content;
    if (typeof content === "string" && content.trim()) return content;
    if (Array.isArray(content)) return content.map(part => part.text ?? "").join("").trim();
    throw new CodingProviderError("upstream", "The coding provider returned no answer.");
  } catch (error) {
    if (error instanceof CodingProviderError) throw error;
    if ((error as { name?: string }).name === "AbortError") throw new CodingProviderError("timeout", safeMessage("timeout"));
    throw new CodingProviderError("transient", safeMessage("transient"));
  } finally {
    clearTimeout(timer);
  }
}

export async function invokeAutomaticCodingLLM(messages: Message[], fetchImpl: typeof fetch = fetch): Promise<string> {
  const providers = configuredProviders();
  if (!providers.length) throw new CodingProviderError("configuration", safeMessage("configuration"));

  let lastError: CodingProviderError | undefined;
  for (const provider of providers) {
    try {
      return await invokeProvider(provider, messages, fetchImpl);
    } catch (error) {
      const providerError = error instanceof CodingProviderError
        ? error
        : new CodingProviderError("transient", safeMessage("transient"));
      lastError = providerError;
      if (!canFallback(providerError)) throw providerError;
    }
  }
  throw lastError ?? new CodingProviderError("configuration", safeMessage("configuration"));
}
