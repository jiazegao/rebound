/**
 * The news collector: what Energy questions are written from (plan step 2). DOE's Energy questions open with
 * research at one of its national laboratories, so each of ours starts from a dated item on a lab's own news page.
 *
 *   npx tsx scripts/gen/news.ts [--per-lab 8] [--budget 30]     (npm run gen:news)
 *   npx tsx scripts/gen/news.ts --count                         (what is in store; free, and reads no website)
 *
 * It reads the page where each lab lists its articles (data/labs.json), opens the newest, and has a small model say in
 * two sentences what each one's research is (steps/news.ts). An award, a contract or a new director is not research,
 * and is dropped; so is anything older than two years.
 *
 * It is a polite guest: one request at a time to a site, seconds apart, under a plain name, within the site's
 * robots.txt. A lab whose site refuses is left out, and nothing tries to get round that.
 *
 * The items are kept in the bank folder (ledger.ts), not in this public repository: a list of them shows what
 * unreleased questions are about. An item is used for one question and never again.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { topicsForSubject } from '../../src/core/taxonomy';
import type { Lab, LabTable } from './labs';
import { BANK_DIR } from './ledger';
import { TOPIC_LIMIT } from './plan';
import type { NewsItem, Slot } from './types';

export const NEWS_FILE = path.join(BANK_DIR, 'news', 'items.jsonl');
/** An item older than this is dropped: research moves on, and a lab's page with it. */
export const NEWS_MAX_DAYS = 730;
/** The name the collector gives itself. */
export const AGENT = 'lab-news-reader/1.0';
/** Seconds between two requests to one site, when its robots.txt asks for no more. */
export const MIN_DELAY = 4;
/** The Energy topic of research at DOE's laboratories. */
const LAB_RESEARCH = 'energy.doe-labs';

/* ------------------------------------------------------------------ */
/* Reading pages                                                       */
/* ------------------------------------------------------------------ */

const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: '’', nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', hellip: '…', deg: '°', micro: 'µ', times: '×', shy: '' };

/** HTML's text: tags and scripts gone, entities read, spaces collapsed. */
export function htmlText(html: string): string {
  return html
    .replace(/<(script|style|noscript|svg)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (whole, name: string) => NAMED[name.toLowerCase()] ?? whole)
    .replace(/\s+/g, ' ')
    .trim();
}

/** Whether two addresses belong to one site: the same host, or hosts under the same last two names ("news.fnal.gov" and "fnal.gov"). */
export function sameSite(a: string, b: string): boolean {
  const tail = (host: string) => host.toLowerCase().split('.').slice(-2).join('.');
  try {
    return tail(new URL(a).hostname) === tail(new URL(b).hostname);
  } catch {
    return false;
  }
}

/**
 * The articles a page lists: links within the site whose address fits the lab's pattern, each with the longest words
 * any of its links has (an image and a "Read more" repeat an address without its headline), in the page's order. Labs
 * list the newest first.
 */
export function articleLinks(html: string, page: string, pattern: string): Array<{ url: string; headline: string }> {
  const out = new Map<string, string>();
  const article = new RegExp(pattern);
  for (const m of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    const href = /\bhref\s*=\s*["']([^"'#]+)/i.exec(m[1]!)?.[1];
    if (!href) continue;
    const label = /\b(?:aria-label|title)\s*=\s*"([^"]+)"/i.exec(m[1]!)?.[1] ?? '';
    const words = htmlText(m[2]!) || htmlText(label);
    let url: URL;
    try {
      url = new URL(href.trim(), page);
    } catch {
      continue;
    }
    url.hash = '';
    if (!/^https?:$/.test(url.protocol) || !sameSite(url.href, page) || !article.test(url.pathname + url.search)) continue;
    const headline = words.replace(/^(continue reading( about)?|read (more|article|story)( about)?)[:\s]*/i, '');
    if (!out.has(url.href) || headline.length > out.get(url.href)!.length) out.set(url.href, headline);
  }
  return [...out].map(([url, headline]) => ({ url, headline }));
}

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];

/** The first date in a text as "YYYY-MM-DD": "2026-12-03T…", "December 3, 2026", "Dec. 3, 2026" or "3 December 2026". */
export function findDate(text: string): string | null {
  const day = (y: string, m: number, d: string) => (m >= 1 && m <= 12 && Number(d) >= 1 && Number(d) <= 31 ? `${y}-${String(m).padStart(2, '0')}-${d.padStart(2, '0')}` : null);
  const iso = /\b(20\d\d)-(\d\d)-(\d\d)/.exec(text);
  const month = (name: string) => MONTHS.findIndex((m) => m.startsWith(name.toLowerCase().slice(0, 3))) + 1;
  const names = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
  const us = new RegExp(`\\b${names}\\.?\\s+(\\d{1,2}),?\\s+(20\\d\\d)\\b`, 'i').exec(text);
  const other = new RegExp(`\\b(\\d{1,2})\\s+${names}\\.?,?\\s+(20\\d\\d)\\b`, 'i').exec(text);
  const found = [
    ...(iso ? [{ at: iso.index, date: day(iso[1]!, Number(iso[2]), iso[3]!) }] : []),
    ...(us ? [{ at: us.index, date: day(us[3]!, month(us[1]!), us[2]!) }] : []),
    ...(other ? [{ at: other.index, date: day(other[3]!, month(other[2]!), other[1]!) }] : []),
  ].filter((f): f is { at: number; date: string } => f.date !== null);
  return found.sort((a, b) => a.at - b.at)[0]?.date ?? null;
}

export interface Article {
  lab: string;
  url: string;
  title: string;
  /** "YYYY-MM-DD" */
  date: string;
  /** The article's paragraphs, cut to a length a small model reads for a fraction of a cent. */
  text: string;
}

/** The most of an article's words that are kept. */
export const ARTICLE_CHARS = 7000;

/** What an article's page says: its title, the day it was published and its paragraphs. Null when one of them is missing. */
export function readArticle(html: string): Omit<Article, 'lab' | 'url'> | null {
  const meta = (name: string) => {
    const tag = new RegExp(`<meta\\b[^>]*(?:property|name|itemprop)\\s*=\\s*["']${name}["'][^>]*>`, 'i').exec(html)?.[0] ?? '';
    return htmlText(/\bcontent\s*=\s*"([^"]*)"/i.exec(tag)?.[1] ?? /\bcontent\s*=\s*'([^']*)'/i.exec(tag)?.[1] ?? '');
  };
  const heading = htmlText(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(html)?.[1] ?? '');
  // Without a heading, the page's own title, which often ends with the site's name.
  const named = (meta('og:title') || htmlText(/<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? '')).replace(/\s+\|[^|]*$/, '');
  const title = heading.split(' ').length >= 3 ? heading : named || heading;
  const body = /<main\b[\s\S]*<\/main>/i.exec(html)?.[0] ?? /<article\b[\s\S]*<\/article>/i.exec(html)?.[0] ?? html;
  const stated = [meta('article:published_time'), meta('datePublished'), /"datePublished"\s*:\s*"([^"]+)"/i.exec(html)?.[1] ?? '', /<time\b[^>]*datetime\s*=\s*["']([^"']+)/i.exec(body)?.[1] ?? '', meta('date'), meta('dcterms.date'), meta('dcterms.created')];
  const found = [...body.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => ({ at: m.index, text: htmlText(m[1]!) })).filter((p) => p.text.length >= 60);
  // A page that states no date in its code prints one between its heading and its first lines, or just before those.
  const heads = html.search(/<h1\b/i);
  const start = found[0]?.at ?? 0;
  const date = stated.map((s) => findDate(s)).find((d) => d) ?? (heads >= 0 ? findDate(htmlText(html.slice(heads)).slice(0, 1500)) : null) ?? findDate(htmlText(body.slice(Math.max(0, start - 2500), start + 1500)));
  const text = [...new Set(found.map((p) => p.text))].join('\n').slice(0, ARTICLE_CHARS);
  return title && date && text.length >= 300 ? { title, date, text } : null;
}

/** The rules of a robots.txt that bind this collector: which paths it may read, and the seconds to wait between requests. */
export function robotsRules(text: string, agent = AGENT): { allows: (pathname: string) => boolean; delay: number } {
  const name = agent.split('/')[0]!.toLowerCase();
  const groups: Array<{ agents: string[]; rules: Array<{ allow: boolean; path: string }>; delay: number }> = [];
  let open = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, '').trim();
    const m = /^([A-Za-z-]+)\s*:\s*(.*)$/.exec(line);
    if (!m) continue;
    const field = m[1]!.toLowerCase();
    const value = m[2]!.trim();
    if (field === 'user-agent') {
      if (!open) groups.push({ agents: [], rules: [], delay: 0 });
      groups[groups.length - 1]!.agents.push(value.toLowerCase());
      open = true;
      continue;
    }
    open = false;
    const group = groups[groups.length - 1];
    if (!group) continue;
    if (field === 'disallow' && value) group.rules.push({ allow: false, path: value });
    if (field === 'allow' && value) group.rules.push({ allow: true, path: value });
    if (field === 'crawl-delay' && Number(value) > 0) group.delay = Number(value);
  }
  const named = groups.filter((g) => g.agents.some((a) => a !== '*' && name.includes(a)));
  const mine = named.length ? named : groups.filter((g) => g.agents.includes('*'));
  const rules = mine.flatMap((g) => g.rules);
  const matches = (rule: string, pathname: string) => new RegExp(`^${rule.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\\$$/, '$')}`).test(pathname);
  return {
    // The longest rule that matches decides, and allowing wins a tie, as search engines read it.
    allows: (pathname) => {
      const best = rules.filter((r) => matches(r.path, pathname)).sort((a, b) => b.path.length - a.path.length || Number(b.allow) - Number(a.allow))[0];
      return best?.allow ?? true;
    },
    delay: Math.max(0, ...mine.map((g) => g.delay)),
  };
}

/* ------------------------------------------------------------------ */
/* Collecting                                                          */
/* ------------------------------------------------------------------ */

export interface CollectOptions {
  /** How many articles to read of each lab, newest first. */
  perLab: number;
  /** Articles already in store, by address: not read again. */
  known?: ReadonlySet<string>;
  today?: string;
  fetch?: typeof fetch;
  /** Waits between requests; a test passes one that does not. */
  wait?: (seconds: number) => Promise<void>;
  log?: (line: string) => void;
}

const daysBetween = (from: string, to: string) => (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000;

/** A site refused, or could not be read: the lab is left out of this collection. */
class Refusal extends Error {}

/** Headlines that are not research, whatever the article says: not worth a request. */
const NOT_RESEARCH = /\b(award(s|ed)?|honou?r(s|ed)?|named|appoint(s|ed|ment)?|elected|fellows?(hip)?|wins?|prize|recogniz(es|ed)|director|ceo|president|contract|joint appointment|anniversary|celebrates?|internships?|interns?|workforce|summit|conference|open house|job|hiring|scholarships?|donat(es|ion)|visit(s|ed)?|tour|ribbon|groundbreaking|memorandum|mou|statement|science bowl|students?|teachers?)\b/i;

/** One lab's recent articles, read politely. */
async function collectLab(lab: Lab, o: Required<Pick<CollectOptions, 'perLab' | 'fetch' | 'wait'>> & { known: ReadonlySet<string>; today: string }): Promise<Article[]> {
  const page = (lab.list ?? lab.news!).replace('{year}', o.today.slice(0, 4));
  const rules = new Map<string, ReturnType<typeof robotsRules>>();
  let first = true;
  const read = async (url: string, delay: number): Promise<{ status: number; body: string; url: string }> => {
    if (!first) await o.wait(delay);
    first = false;
    const response = await o.fetch(url, { headers: { 'user-agent': AGENT, accept: 'text/html,text/plain' }, redirect: 'follow', signal: AbortSignal.timeout(30_000) });
    return { status: response.status, body: await response.text(), url: response.url || url };
  };
  const rulesFor = async (url: string) => {
    const { origin } = new URL(url);
    if (!rules.has(origin)) {
      const got = await read(`${origin}/robots.txt`, MIN_DELAY);
      // No robots.txt means no rules; a server that refuses even that is refusing.
      if (got.status === 401 || got.status === 403) throw new Refusal(`its robots.txt answered ${got.status}`);
      rules.set(origin, robotsRules(got.status === 200 ? got.body : ''));
    }
    return rules.get(origin)!;
  };
  const get = async (url: string) => {
    const rule = await rulesFor(url);
    const { pathname, search } = new URL(url);
    if (!rule.allows(pathname + search)) return null;
    const got = await read(url, Math.max(MIN_DELAY, rule.delay));
    if (got.status === 401 || got.status === 403 || got.status === 429) throw new Refusal(`it answered ${got.status}`);
    return got.status === 200 ? got : null;
  };
  const index = await get(page);
  if (!index) throw new Refusal('its news page may not be read, or did not load');
  const links = articleLinks(index.body, index.url, lab.articles!).filter((l) => !o.known.has(l.url) && !NOT_RESEARCH.test(l.headline));
  const out: Article[] = [];
  for (const link of links.slice(0, o.perLab)) {
    const got = await get(link.url);
    const article = got && readArticle(got.body);
    if (!article) continue;
    const age = daysBetween(article.date, o.today);
    if (age < -1 || age > NEWS_MAX_DAYS || NOT_RESEARCH.test(article.title)) continue;
    out.push({ lab: lab.name, url: link.url, ...article });
  }
  return out;
}

/** Recent articles from every lab whose site lists them, the labs side by side. A lab that refuses is left out, and named. */
export async function collectArticles(table: LabTable, options: CollectOptions): Promise<{ articles: Article[]; refused: Array<{ lab: string; why: string }> }> {
  const log = options.log ?? (() => {});
  const o = {
    perLab: options.perLab,
    known: options.known ?? new Set<string>(),
    today: options.today ?? new Date().toISOString().slice(0, 10),
    fetch: options.fetch ?? fetch,
    wait: options.wait ?? ((seconds: number) => new Promise<void>((resolve) => setTimeout(resolve, seconds * 1000))),
  };
  const refused: Array<{ lab: string; why: string }> = [];
  const found = await Promise.all(
    table.labs
      .filter((lab) => lab.news && lab.articles)
      .map(async (lab) => {
        try {
          const articles = await collectLab(lab, o);
          log(`${lab.name}: ${articles.length} articles`);
          return articles;
        } catch (err) {
          const why = err instanceof Error ? err.message : String(err);
          refused.push({ lab: lab.name, why });
          log(`${lab.name}: left out, ${why}`);
          return [];
        }
      }),
  );
  return { articles: found.flat(), refused };
}

/** An item's id: the lab, the day and a few characters of the address. */
export function newsId(lab: string, date: string, url: string, table: LabTable): string {
  const id = table.labs.find((l) => l.name === lab)?.id ?? 'lab';
  return `${id}-${date}-${createHash('sha256').update(url).digest('hex').slice(0, 6)}`;
}

/* ------------------------------------------------------------------ */
/* The store, and giving items to slots                                */
/* ------------------------------------------------------------------ */

/** The collected items, one a line. A file that does not exist yet is an empty store. */
export function loadNews(file = NEWS_FILE): NewsItem[] {
  if (!existsSync(file)) return [];
  return readFileSync(file, 'utf8')
    .split('\n')
    .filter((l) => l.trim())
    .map((l) => JSON.parse(l) as NewsItem);
}

export function saveNews(items: readonly NewsItem[], file = NEWS_FILE): void {
  mkdirSync(path.dirname(file), { recursive: true });
  const unique = [...new Map(items.map((i) => [i.id, i])).values()].sort((a, b) => a.id.localeCompare(b.id));
  writeFileSync(file, unique.map((i) => JSON.stringify(i)).join('\n') + (unique.length ? '\n' : ''));
}

/** The items a question may still be written from: not used yet, and young enough. Newest first. */
export function openNews(items: readonly NewsItem[], used: ReadonlySet<string>, today = new Date().toISOString().slice(0, 10)): NewsItem[] {
  return items.filter((i) => !used.has(i.id) && daysBetween(i.date, today) <= NEWS_MAX_DAYS).sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
}

/** How many of a round's Energy slots one lab may open. */
export const LAB_LIMIT = 2;

/** The areas an item can be in, for the model that sorts them: the Energy topics, with lab research divided into its own areas. */
export const NEWS_AREAS: Array<{ id: string; name: string }> = topicsForSubject('energy').flatMap((t) => (t.id === LAB_RESEARCH ? t.concepts.filter((c) => !/history/.test(c.id)).map((c) => ({ id: c.id, name: c.name })) : [{ id: t.id, name: t.name }]));

/** The Energy topic an area belongs to. */
export const topicOfArea = (area: string): string => (area.startsWith(`${LAB_RESEARCH}.`) ? LAB_RESEARCH : area);

const areaOf = (item: NewsItem) => item.area ?? item.topic ?? '';

/**
 * Give each Energy slot an unused news item, and return the slots with `newsId` set and the item's topic, since the
 * question has to be about it. An item on the topic the plan drew is taken when there is one.
 *
 * Variety is kept by area of science, not by topic: of DOE's 2019–22 high school Energy questions 88% are about
 * research at its laboratories, which is a single topic, and what differs is whether that research is on materials,
 * cells, particles or the sky. In the November 2026 pilot three of a round's six Energy questions were about
 * neutrons. So no area and no lab fills more than two slots of a round. Slots of other categories pass unchanged.
 *
 * `kept` are Energy slots of the same round that are filled already: their areas and labs count.
 */
export function assignNews(slots: readonly Slot[], open: readonly NewsItem[], byId: ReadonlyMap<string, NewsItem>, kept: readonly Slot[] = []): Slot[] {
  const areas = new Map<string, number>();
  const labs = new Map<string, number>();
  const count = (map: Map<string, number>, key: string) => map.set(key, (map.get(key) ?? 0) + 1);
  for (const s of kept) {
    const item = s.newsId ? byId.get(s.newsId) : undefined;
    count(areas, item ? areaOf(item) : s.topic);
    if (item) count(labs, item.lab);
  }
  const free = [...open];
  const taken = new Map<string, NewsItem>();
  const take = (slot: Slot, item: NewsItem) => {
    taken.set(slot.id, item);
    free.splice(free.indexOf(item), 1);
    count(areas, areaOf(item));
    count(labs, item.lab);
  };
  const room = (item: NewsItem) => (labs.get(item.lab) ?? 0) < LAB_LIMIT && (areas.get(areaOf(item)) ?? 0) < TOPIC_LIMIT;
  /** The least used area first, then the least used lab, then the newest: ties are broken by date, never by chance. */
  const best = (items: NewsItem[]) => items.filter(room).sort((a, b) => (areas.get(areaOf(a)) ?? 0) - (areas.get(areaOf(b)) ?? 0) || (labs.get(a.lab) ?? 0) - (labs.get(b.lab) ?? 0) || b.date.localeCompare(a.date) || a.id.localeCompare(b.id))[0];
  const waiting = slots.filter((s) => s.subject === 'energy' && !s.newsId);
  // First every slot that has an item on its own topic, then the rest: a slot that can change its topic must not take the item of one that need not.
  for (const slot of waiting) {
    const item = best(free.filter((i) => i.topic === slot.topic));
    if (item) take(slot, item);
  }
  for (const slot of waiting) {
    if (taken.has(slot.id)) continue;
    const item = best(free);
    if (!item) throw new Error(`No unused news item fits the Energy slot ${slot.id} (a round takes at most ${LAB_LIMIT} from a lab and ${TOPIC_LIMIT} on an area of science): collect more (npm run gen:news).`);
    take(slot, item);
  }
  return slots.map((s) => {
    const item = taken.get(s.id);
    return item ? { ...s, newsId: item.id, topic: item.topic ?? s.topic } : s;
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  // The run itself is in newsRun.ts, so that this file can be tested without the API.
  void import('./newsRun').then((m) => m.main());
}
