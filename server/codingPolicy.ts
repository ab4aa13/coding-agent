const CODING_TERMS = /\b(code|coding|program|programming|software|bug|debug|stack trace|exception|error|api|backend|frontend|database|sql|javascript|typescript|python|java|rust|go|react|node|express|trpc|drizzle|git|github|html|css|function|class|component|test|compile|build|refactor|repository|repo|file|script|algorithm)\b/i;
const NON_CODING_ONLY = /^(?:tell me|explain|write|create|plan|suggest|recommend|translate|summari[sz]e|what is|who is|where is|when is|how do i)\b/i;

export type CodingPolicyResult = { allowed: true } | { allowed: false; reason: string };

export function checkCodingPolicy(input: string): CodingPolicyResult {
  const prompt = input.trim();
  if (!prompt) return { allowed: false, reason: "Coding requests must include a prompt." };
  if (prompt.length > 50_000) return { allowed: false, reason: "Coding requests are limited to 50,000 characters." };
  if (!CODING_TERMS.test(prompt) && NON_CODING_ONLY.test(prompt)) {
    return { allowed: false, reason: "This route only supports software-development requests." };
  }
  if (!CODING_TERMS.test(prompt)) {
    return { allowed: false, reason: "This route only supports software-development requests." };
  }
  return { allowed: true };
}
