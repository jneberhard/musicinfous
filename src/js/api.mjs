// Retry temporary upstream outages; authentication and other permanent failures
// should be surfaced immediately rather than reported as empty search results.
export async function requestJson(url, { retries = 2, retryDelayMs = 1200, timeoutMs = 10000 } = {}) {
  for (let attempt = 0; ; attempt++) {
    let response;
    try {
      response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
    } catch (error) {
      if (attempt >= retries) throw error;
      await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
      continue;
    }

    if ((response.status === 429 || response.status >= 500) && attempt < retries) {
      const retryAfter = Number(response.headers.get("Retry-After")) * 1000;
      await new Promise((resolve) => setTimeout(resolve, Math.min(5000, retryAfter || retryDelayMs)));
      continue;
    }

    if (!response.ok) throw new Error(`Music service unavailable (HTTP ${response.status}). Please try again later.`);
    const data = await response.json();
    if (data.error) throw new Error(data.message || data.error);
    return data;
  }
}
