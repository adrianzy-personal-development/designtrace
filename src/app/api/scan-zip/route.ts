import { NextResponse } from 'next/server';
import JSZip from 'jszip';
import { generateDesignMd } from '@/lib/design-md';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_ZIP = 25 * 1024 * 1024;
const MAX_FILES = 5_000;
const MAX_SELECTED = 500;
const MAX_ENTRY_UNCOMPRESSED = 2 * 1024 * 1024;
const MAX_TOTAL_UNCOMPRESSED = 20 * 1024 * 1024;

const MARKUP_EXT = /\.(html?|tsx|jsx|vue|svelte|astro)$/i;
const CSS_EXT = /\.(css|scss|sass|less)$/i;
const IGNORED_DIRS = /(^|\/)(node_modules|\.next|\.git|dist|build|out|coverage|vendor|__MACOSX)\//i;

function isSafeEntry(name: string) {
  const normalized = name.replace(/\\/g, '/');
  return (
    !normalized.startsWith('/') &&
    !normalized.split('/').includes('..') &&
    !IGNORED_DIRS.test(normalized) &&
    !/\.min\.(css|js)$/i.test(normalized)
  );
}

function declaredSize(entry: JSZip.JSZipObject): number {
  const data = (entry as unknown as { _data?: { uncompressedSize?: number } })._data;
  return typeof data?.uncompressedSize === 'number' ? data.uncompressedSize : 0;
}

export async function POST(req: Request) {
  try {
    const form = await req.formData().catch(() => null);
    const file = form?.get('file');
    if (!(file instanceof File)) throw new Error('ZIP file tidak ditemukan.');
    if (file.size > MAX_ZIP) throw new Error('ZIP terlalu besar. Maksimum 25 MB.');

    let zip: JSZip;
    try {
      zip = await JSZip.loadAsync(await file.arrayBuffer());
    } catch {
      throw new Error('File bukan ZIP yang valid atau rusak.');
    }

    const entries = Object.values(zip.files);
    if (entries.length > MAX_FILES) throw new Error('Terlalu banyak file di dalam ZIP.');

    const selected = entries
      .filter(e => !e.dir && isSafeEntry(e.name) && (MARKUP_EXT.test(e.name) || CSS_EXT.test(e.name)))
      .slice(0, MAX_SELECTED);

    let total = 0;
    let html = '';
    let css = '';
    const inspected: string[] = [];

    for (const entry of selected) {
      const declared = declaredSize(entry);
      if (declared > MAX_ENTRY_UNCOMPRESSED) continue;
      if (total + declared > MAX_TOTAL_UNCOMPRESSED) break;

      const content = (await entry.async('string')).slice(0, 400_000);
      total += content.length;
      inspected.push(entry.name);

      if (CSS_EXT.test(entry.name)) {
        css += `\n${content}`;
      } else {
        html += `\n${content}`;
        for (const m of content.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) css += `\n${m[1]}`;
      }
    }

    if (!inspected.length) {
      throw new Error('Tidak ada file HTML/CSS/JSX/Vue yang bisa dibaca di dalam ZIP.');
    }

    const designMd = generateDesignMd({ source: file.name, pages: 1, html, css, files: inspected });

    return NextResponse.json({
      designMd,
      summary: `${inspected.length} files inspected · ${html.length.toLocaleString('en-US')} HTML/JSX bytes · ${css.length.toLocaleString('en-US')} CSS bytes`,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'ZIP scan gagal.' },
      { status: 400 },
    );
  }
}
