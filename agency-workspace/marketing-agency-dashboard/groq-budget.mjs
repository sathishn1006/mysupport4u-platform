// Conservative Groq request sizing. TPM includes prompt and generated tokens.
// Character estimation is intentionally cautious because model tokenizers differ.
export const GROQ_TPM_LIMIT = 8000;
export const GROQ_TPM_SAFETY_LIMIT = 7400;

export function compactPromptText(value, maxChars) {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  if (text.length <= maxChars) return text;
  if (maxChars < 80) return text.slice(0, maxChars);
  const marker = ' …[trimmed]… ';
  const tailLength = Math.min(Math.floor(maxChars * 0.22), Math.max(20, Math.floor(maxChars * 0.18)));
  const headLength = Math.max(1, maxChars - marker.length - tailLength);
  return `${text.slice(0, headLength)}${marker}${text.slice(-tailLength)}`;
}

export function estimateGroqRequestTokens({ system = '', prompt = '', maxTokens = 1200 }) {
  const characters = String(system).length + String(prompt).length;
  // 1 token per 3 characters plus 250 tokens for message framing/estimation margin.
  const estimatedInputTokens = Math.ceil(characters / 3) + 250;
  return estimatedInputTokens + Math.max(1, Number(maxTokens) || 1200);
}

export function assertGroqRequestBudget({ system = '', prompt = '', maxTokens = 1200 }) {
  const estimatedTokens = estimateGroqRequestTokens({ system, prompt, maxTokens });
  if (estimatedTokens > GROQ_TPM_SAFETY_LIMIT) {
    throw new Error(
      `This AI request is estimated at ${estimatedTokens} tokens including its response allowance, above the safe ${GROQ_TPM_SAFETY_LIMIT}-token limit for the ${GROQ_TPM_LIMIT}-TPM Groq tier. The request was stopped before sending. Shorten the task or client context and retry.`
    );
  }
  return { estimatedTokens, safetyLimit: GROQ_TPM_SAFETY_LIMIT, providerLimit: GROQ_TPM_LIMIT };
}
