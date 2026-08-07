export interface SendEmailRequest {
  to: string;
  subject: string;
  template: string;
  data: Record<string, string>;
}

export interface SendEmailResponse {
  success: boolean;
  message?: string;
}

const MAX_RETRIES = 3;
const INITIAL_BACKOFF_MS = 1000;
const TIMEOUT_MS = 10000;

/**
 * Sends an email using the Laravel Mail Relay API.
 * Retries up to 3 times on failure with exponential backoff.
 * Logs failures to console but does not crash.
 */
export async function sendEmail(
  payload: SendEmailRequest
): Promise<SendEmailResponse> {
  const url = process.env.VITE_MAIL_RELAY_URL;
  const apiKey = process.env.MAIL_RELAY_API_KEY;

  if (!url || !apiKey) {
    console.error(
      `[mail-relay] Missing VITE_MAIL_RELAY_URL or MAIL_RELAY_API_KEY environment variables.`
    );
    return { success: false, message: "Missing mail relay configuration" };
  }

  let attempt = 0;
  let backoffMs = INITIAL_BACKOFF_MS;

  while (attempt <= MAX_RETRIES) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-API-KEY": apiKey,
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      const result = await response.json().catch(() => null);

      if (response.ok && result?.success) {
        console.log(`[mail-relay] Sent email to ${payload.to} using template '${payload.template}'`);
        return { success: true };
      }

      const errorMessage = result?.message || `HTTP ${response.status} ${response.statusText}`;
      
      if (attempt === MAX_RETRIES) {
        console.error(`[mail-relay] Final failure to send to ${payload.to}: ${errorMessage}`);
        return { success: false, message: errorMessage };
      }

    } catch (error: any) {
      clearTimeout(timeoutId);
      const isAbort = error.name === 'AbortError';
      const errorMessage = isAbort ? 'Request timed out' : error.message;

      if (attempt === MAX_RETRIES) {
        console.error(`[mail-relay] Final failure to send to ${payload.to}: ${errorMessage}`);
        return { success: false, message: errorMessage };
      }
    }

    // Prepare for next attempt
    console.warn(`[mail-relay] Attempt ${attempt + 1} failed for ${payload.to}, retrying in ${backoffMs}ms...`);
    await new Promise(resolve => setTimeout(resolve, backoffMs));
    backoffMs *= 2;
    attempt++;
  }

  return { success: false, message: "Exhausted all retries" };
}
