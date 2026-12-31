import { validateRemoteUrl } from './security';

const USER_AGENT = 'Mozilla/5.0 (compatible; DesignTraceScanner/0.3)';

export type RemoteText = { url: URL; response: Response; text: string };

type Options = {
  maxBytes: number;
  timeoutMs?: number;
  maxRedirects?: number;
  accept?: string;
};

export async function readCapped(response: Response, maxBytes: number): Promise<string> {
  if (!response.body) return (await response.text()).slice(0, maxBytes);
  const reader = response.body.getReader();
  const chunks: Buffer[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(Buffer.from(value));
    total += value.byteLength;
    if (total >= maxBytes) {
      await reader.cancel().catch(() => {});
      break;
    }
  }
  return Buffer.concat(chunks).subarray(0, maxBytes).toString('utf8');
}

async function discard(response: Response) {
  await response.body?.cancel().catch(() => {});
}

/**
 * Fetch a public URL. Redirects are followed manually (max N hops) and every
 * hop is re-validated against the SSRF rules, so http->https / www redirects
 * work without opening a hole to internal hosts.
 */
export async function fetchRemoteText(raw: string | URL, opts: Options): Promise<RemoteText> {
  const { maxBytes, timeoutMs = 10_000, maxRedirects = 5, accept = '*/*' } = opts;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let current = String(raw);

  try {
    for (let hop = 0; hop <= maxRedirects; hop++) {
      const url = await validateRemoteUrl(current);
      const response = await fetch(url, {
        signal: controller.signal,
        redirect: 'manual',
        headers: { 'user-agent': USER_AGENT, accept },
        cache: 'no-store',
      });

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        await discard(response);
        if (!location) throw new Error('Target melakukan redirect tanpa tujuan.');
        try {
          current = new URL(location, url).toString();
        } catch {
          throw new Error('Redirect target tidak valid.');
        }
        continue;
      }

      if (!response.ok) {
        await discard(response);
        throw new Error(`Target mengembalikan HTTP ${response.status}.`);
      }

      const text = await readCapped(response, maxBytes);
      return { url, response, text };
    }
    throw new Error('Terlalu banyak redirect.');
  } catch (error) {
    if (controller.signal.aborted) throw new Error('Target terlalu lama merespons (timeout).');
    if (error instanceof TypeError) throw new Error('Gagal terhubung ke target.');
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
