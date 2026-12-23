// A single in-process queue prevents concurrent dashboard tasks from bursting
// the shared Groq token allowance. Retries are limited to temporary 429 errors.
export function createGroqRequestQueue({
  wait = ms => new Promise(resolve => setTimeout(resolve, ms)),
  maxRetries = 3,
  fallbackDelayMs = 5000,
  maxDelayMs = 60000
} = {}) {
  let tail = Promise.resolve();

  return function scheduleGroqRequest(request) {
    const run = async () => {
      for (let attempt = 0; ; attempt += 1) {
        try {
          return await request();
        } catch (error) {
          const retryable = error?.status === 429 || error?.retryable === true;
          if (!retryable || attempt >= maxRetries) throw error;
          const exponential = Math.min(maxDelayMs, fallbackDelayMs * (2 ** attempt));
          const requested = Number(error?.retryAfterMs);
          const delay = Number.isFinite(requested) && requested > 0
            ? Math.min(maxDelayMs, requested)
            : exponential;
          await wait(delay);
        }
      }
    };

    const result = tail.then(run, run);
    // Keep the queue alive after a failed request while returning its rejection
    // to the caller that owns that request.
    tail = result.catch(() => undefined);
    return result;
  };
}

export function groqRetryDelayMs({ retryAfter, message = '' } = {}) {
  if (retryAfter) {
    const seconds = Number(retryAfter);
    if (Number.isFinite(seconds) && seconds > 0) return Math.ceil(seconds * 1000);
    const dateDelay = Date.parse(retryAfter) - Date.now();
    if (Number.isFinite(dateDelay) && dateDelay > 0) return dateDelay;
  }
  const match = String(message).match(/try again in\s+([\d.]+)\s*s/i);
  return match ? Math.ceil(Number(match[1]) * 1000) : undefined;
}
