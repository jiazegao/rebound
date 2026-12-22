/**
 * Running the news collector (news.ts): reads the labs' pages, has a small model read each article, and adds what is
 * research to the store in the bank folder. The articles are kept beside the items while they are being read, so a
 * run that is stopped does not ask the labs' sites for the same pages again.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { loadLabs, type LabTable } from './labs';
import { usedNews } from './bank';
import { BANK_DIR, readLedger } from './ledger';
import type { ModelApi, ModelReply } from './llm';
import { collectArticles, loadNews, NEWS_AREAS, newsId, openNews, saveNews, topicOfArea, type Article, type CollectOptions } from './news';
import { newsPrompt, newsRequest, readNews } from './steps/news';
import { NEWS_PURSE, runTrial, trialArgs, type TrialArgs } from './trials/common';
import type { NewsItem } from './types';

export const NEWS_READER = 'claude-haiku-5-5';
const ARTICLES_FILE = path.join(BANK_DIR, 'news', 'articles.jsonl');

const readLines = <T>(file: string): T[] =>
  existsSync(file)
    ? readFileSync(file, 'utf8')
        .split('\n')
        .filter((l) => l.trim())
        .map((l) => JSON.parse(l) as T)
    : [];

/** How many open items there are in each area and from each lab: counts, never what they say. */
export function newsCounts(items: readonly NewsItem[]) {
  const by = (key: (i: NewsItem) => string) => {
    const out: Record<string, number> = {};
    for (const i of items) out[key(i)] = (out[key(i)] ?? 0) + 1;
    return out;
  };
  return { items: items.length, areas: by((i) => i.area ?? i.topic ?? 'none'), labs: by((i) => i.lab) };
}

export async function collectNews(args: TrialArgs, options: Partial<CollectOptions> & { api?: ModelApi; table?: LabTable } = {}): Promise<{ added: number; open: NewsItem[] }> {
  const labs = options.table ?? loadLabs();
  const before = loadNews();
  const kept = readLines<Article>(ARTICLES_FILE);
  const known = new Set([...before.map((i) => i.url), ...kept.map((a) => a.url)]);
  const { articles } = await collectArticles(labs, { perLab: 8, log: (line) => console.log(`  ${line}`), ...options, known });
  const all = [...kept, ...articles];
  mkdirSync(path.dirname(ARTICLES_FILE), { recursive: true });
  writeFileSync(ARTICLES_FILE, all.map((a) => JSON.stringify(a)).join('\n') + (all.length ? '\n' : ''));

  const idOf = (a: Article) => newsId(a.lab, a.date, a.url, labs);
  const requests = all.map((a) => newsRequest(idOf(a), a, NEWS_AREAS, args.model));
  const replies = requests.length ? await runTrial(`news-${args.model}-${newsPrompt(NEWS_AREAS)}`, requests, args, 250, options.api) : new Map<string, ModelReply>();
  const items = all.flatMap((a): NewsItem[] => {
    const reply = replies.get(idOf(a));
    const reading = reply ? readNews(reply, NEWS_AREAS) : null;
    return reading ? [{ id: idOf(a), lab: a.lab, date: a.date, url: a.url, title: a.title, summary: reading.summary, topic: topicOfArea(reading.area), area: reading.area }] : [];
  });
  saveNews([...before, ...items]);
  const now = loadNews();
  return { added: now.length - before.length, open: openNews(now, usedNews(readLedger())) };
}

export async function main(argv = process.argv.slice(2)): Promise<void> {
  try {
    if (argv.includes('--count')) {
      console.log(JSON.stringify(newsCounts(openNews(loadNews(), usedNews(readLedger()))), null, 1));
      return;
    }
    const i = argv.indexOf('--per-lab');
    const asked = trialArgs({ model: NEWS_READER, mode: 'live' }, argv);
    const args: TrialArgs = { ...asked, stage: NEWS_PURSE.name, budget: argv.includes('--budget') ? asked.budget : NEWS_PURSE.budget };
    const { added, open } = await collectNews(args, i >= 0 ? { perLab: Number(argv[i + 1]) } : {});
    console.log(`\n${added} new items. Open items, by area and lab:`);
    console.log(JSON.stringify(newsCounts(open), null, 1));
  } catch (err) {
    console.error(err instanceof Error ? `Stopped: ${err.message}` : err);
    process.exitCode = 1;
  }
}
