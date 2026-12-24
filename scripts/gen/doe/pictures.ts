/**
 * Stage E: a question as DOE printed it, with its answer line, cut out of the PDF as a picture.
 *
 * The library's text was read out of these PDFs, and it has lost a root sign, a fraction or a minus sign before. Whoever
 * judges a key has to see what DOE printed, and not only what we read. The PDFs are those that `npm run data:fetch` keeps
 * in .cache/doe/pdf. Nothing is downloaded here.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Question } from '../../../src/core/schema';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const PDFS = path.join(ROOT, '.cache', 'doe', 'pdf');
/** Pixels to a point: small print stays readable, and a picture stays under about 100 KB. */
const SCALE = 1.7;

/** A piece of text on a page, in the order it is printed. `y` is measured in points from the page's foot. */
export interface Piece {
  page: number;
  y: number;
  text: string;
}

const letters = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');

/** The piece a question starts in, the one its answer line starts in, and whether its answer was seen there; null when it is not found. */
export function locate(pieces: readonly Piece[], q: Pick<Question, 'stem' | 'answer'>): { first: Piece; answer: Piece; answerSeen: boolean } | null {
  let all = '';
  const owner: Piece[] = [];
  const starts = new Map<Piece, number>();
  for (const p of pieces) {
    const t = letters(p.text);
    starts.set(p, all.length);
    for (let i = 0; i < t.length; i++) owner.push(p);
    all += t;
  }
  const whole = letters(q.stem);
  // Without the pronunciation guides too: DOE sets some of them apart from the line they belong to.
  const bare = letters(q.stem.replace(/\[[^\]]*\]/g, ' '));
  let at = -1;
  for (const w of [whole, bare]) for (const n of [90, 60, 40, 30, 22]) if (at < 0 && w.length >= n) at = all.indexOf(w.slice(0, n));
  // An oddly set stem: any stretch of it that is found will do.
  for (let k = 0; at < 0 && k + 26 <= whole.length; k += 6) at = all.indexOf(whole.slice(k, k + 26));
  if (at < 0 && whole.length >= 10) at = all.indexOf(whole.slice(0, 14));
  if (at < 0) return null;
  // The line that opens with ANSWER. A question can have the word in it too, so any other place is only a last resort.
  const opens = pieces.slice(pieces.indexOf(owner[at]!) + 1).find((p) => /^\s*ANSWER\b/.test(p.text));
  const line = opens ? starts.get(opens)! : all.indexOf('answer', at + Math.min(whole.length, 60) / 2);
  return { first: owner[at]!, answer: line >= 0 ? owner[line]! : owner[at]!, answerSeen: line >= 0 && all.slice(line, line + 260).includes(letters(q.answer).slice(0, 14)) };
}

/** The cached PDF each round's address leads to. */
export function pdfFiles(root = ROOT): Map<string, string> {
  const entries = ['manifest.json', 'manifest-ms.json'].flatMap((f) => (JSON.parse(readFileSync(path.join(root, 'scripts', 'doe', f), 'utf8')) as { entries: Array<{ url: string; file: string }> }).entries);
  return new Map(entries.map((e) => [e.url, e.file]));
}

/** Make the picture of each question that has none in the folder yet. Returns what a person should look at. */
export async function picture(questions: readonly Question[], folder: string, pdfs = PDFS): Promise<Array<{ id: string; problem: string }>> {
  const { createCanvas } = createRequire(import.meta.url)('@napi-rs/canvas') as { createCanvas: (w: number, h: number) => any };
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const own = `${path.join(ROOT, 'node_modules', 'pdfjs-dist')}/`.replace(/\\/g, '/');
  const files = pdfFiles();
  const problems: Array<{ id: string; problem: string }> = [];
  mkdirSync(folder, { recursive: true });
  for (const q of questions) {
    const out = path.join(folder, `${q.id}.png`);
    if (existsSync(out)) continue;
    const file = path.join(pdfs, files.get(q.source.url ?? '') ?? 'none');
    if (!existsSync(file)) {
      problems.push({ id: q.id, problem: 'its PDF is not in the cache (npm run data:fetch)' });
      continue;
    }
    const doc = await pdfjs.getDocument({ data: new Uint8Array(readFileSync(file)), isEvalSupported: false, verbosity: 0, standardFontDataUrl: `${own}standard_fonts/`, cMapUrl: `${own}cmaps/`, cMapPacked: true }).promise;
    const pieces: Piece[] = [];
    for (let n = 1; n <= doc.numPages; n++) {
      for (const it of (await (await doc.getPage(n)).getTextContent()).items) if ('str' in it && it.str.trim()) pieces.push({ page: n, y: it.transform[5] as number, text: it.str });
    }
    const found = locate(pieces, q);
    if (!found) problems.push({ id: q.id, problem: 'not found in its PDF' });
    else {
      const strips: any[] = [];
      // A question can run over the foot of its page.
      for (let n = found.first.page; n <= Math.min(found.answer.page, found.first.page + 1); n++) {
        const page = await doc.getPage(n);
        const viewport = page.getViewport({ scale: SCALE });
        const whole = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
        await page.render({ canvasContext: whole.getContext('2d'), viewport }).promise;
        const top = n === found.first.page ? Math.max(0, viewport.height - (found.first.y + 26) * SCALE) : 0;
        const foot = n === found.answer.page ? Math.min(viewport.height, viewport.height - (found.answer.y - 52) * SCALE) : viewport.height;
        const strip = createCanvas(whole.width, Math.max(40, Math.round(foot - top)));
        strip.getContext('2d').drawImage(whole, 0, top, whole.width, strip.height, 0, 0, whole.width, strip.height);
        strips.push(strip);
      }
      const sheet = createCanvas(Math.max(...strips.map((s) => s.width)), strips.reduce((h, s) => h + s.height + 4, 0));
      const pen = sheet.getContext('2d');
      pen.fillStyle = '#fff';
      pen.fillRect(0, 0, sheet.width, sheet.height);
      let y = 0;
      for (const s of strips) {
        pen.drawImage(s, 0, y);
        y += s.height + 4;
      }
      writeFileSync(out, sheet.toBuffer('image/png'));
      if (!found.answerSeen) problems.push({ id: q.id, problem: 'its answer was not seen beside it: look at the picture' });
    }
    await doc.destroy();
  }
  return problems;
}
