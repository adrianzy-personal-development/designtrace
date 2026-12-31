import { NextResponse } from 'next/server';
import * as cheerio from 'cheerio';
import { fetchRemoteText } from '@/lib/fetch-remote';
import { generateDesignMd } from '@/lib/design-md';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_HTML = 2_000_000;
const MAX_CSS_PER_FILE = 500_000;
const MAX_CSS_FILES = 8;

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const rawUrl = typeof body?.url === 'string' ? body.url : '';

    const { url: pageUrl, response, text: html } = await fetchRemoteText(rawUrl, {
      maxBytes: MAX_HTML,
      accept: 'text/html,application/xhtml+xml',
    });

    const type = (response.headers.get('content-type') || '').toLowerCase();
    if (type && !type.includes('text/html') && !type.includes('application/xhtml')) {
      throw new Error('URL target bukan halaman HTML.');
    }

    const $ = cheerio.load(html);
    let css = '';
    $('style').each((_, element) => {
      css += `\n${$(element).text().slice(0, MAX_CSS_PER_FILE)}`;
    });

    const links = new Set<string>();
    $('link[rel~="stylesheet" i]').each((_, element) => {
      const href = $(element).attr('href');
      if (!href) return;
      try {
        links.add(new URL(href, pageUrl).toString());
      } catch {
        // Ignore malformed stylesheet URLs.
      }
    });

    const results = await Promise.allSettled(
      [...links].slice(0, MAX_CSS_FILES).map(href =>
        fetchRemoteText(href, {
          maxBytes: MAX_CSS_PER_FILE,
          timeoutMs: 8_000,
          accept: 'text/css,*/*;q=0.1',
        }),
      ),
    );
    for (const result of results) {
      if (result.status !== 'fulfilled') continue; // one broken stylesheet must not fail the scan
      const cssType = (result.value.response.headers.get('content-type') || '').toLowerCase();
      if (cssType === '' || cssType.includes('text/css')) css += `\n${result.value.text}`;
    }

    const designMd = generateDesignMd({ source: pageUrl.toString(), pages: 1, html, css });

    return NextResponse.json({
      designMd,
      summary: `1 page · ${html.length.toLocaleString('en-US')} HTML bytes · ${css.length.toLocaleString('en-US')} CSS bytes`,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Scan gagal.' },
      { status: 400 },
    );
  }
}
