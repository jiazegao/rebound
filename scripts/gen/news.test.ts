import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import type { LabTable } from './labs';
import type { NewsItem, Slot } from './types';
import { Refused, standIn } from './trials/standin';

// The store, the replies and the spending go to a throwaway bank folder: it has to be named before ledger.ts loads.
const bank = mkdtempSync(path.join(tmpdir(), 'rebound-news-'));
process.env.REBOUND_BANK = bank;
afterAll(() => rmSync(bank, { recursive: true, force: true }));
const { BANK_DIR } = await import('./ledger');
if (BANK_DIR !== bank) throw new Error('The bank folder was fixed before this test redirected it: a static import here loads ledger.ts.');

const { AGENT, articleLinks, assignNews, collectArticles, findDate, htmlText, loadNews, NEWS_AREAS, openNews, readArticle, robotsRules, topicOfArea } = await import('./news');
const { collectNews, newsCounts } = await import('./newsRun');
const { loadLabs } = await import('./labs');
const { newsRequest, newsSystem, readNews } = await import('./steps/news');
const { trialArgs } = await import('./trials/common');

const paragraph = 'Researchers cooled a crystal and watched how heat moved through it, one layer at a time, for several weeks. ';
const page = (title: string, more = '') => `<html><head><meta property="og:title" content="${title} | Lab"><meta property="article:published_time" content="2026-12-03T10:00:00-05:00"></head><body><nav><p>${paragraph}menu words that are not the article</p></nav><main><h1>${title}</h1><p>Short.</p><p>${paragraph}</p><p>A second paragraph says that the crystal conducts heat along one direction far better than along the others.</p><p>${paragraph}It works because atoms in a layer are bound more tightly than the layers are to each other.</p><p>${paragraph}</p>${more}</main></body></html>`;

describe('reading a page', () => {
  it('takes text out of HTML, without its scripts and with its entities read', () => {
    expect(htmlText('<p>Heat&nbsp;&amp; light &#8211; at 5&deg;<script>var x = "<p>no</p>";</script><b>today</b></p>')).toBe('Heat & light – at 5° today');
  });

  it('finds the articles a page lists by the lab’s own pattern, with their longest words', () => {
    const html = `<a href="/news/heat-in-crystals"><img alt=""></a><a href="/news/heat-in-crystals">Heat moves one way in a crystal</a><a class="more" href="/news/heat-in-crystals">Read more</a>
      <a href="/about/people">About the people at the lab</a><a href="https://elsewhere.org/news/other-story">A story on another site</a><a href="https://news.lab.gov/news/second-story#top">Continue reading about the second story</a>`;
    expect(articleLinks(html, 'https://www.lab.gov/news', '^/news/[^/]+$')).toEqual([
      { url: 'https://www.lab.gov/news/heat-in-crystals', headline: 'Heat moves one way in a crystal' },
      { url: 'https://news.lab.gov/news/second-story', headline: 'the second story' },
    ]);
  });

  it('reads the ways a date is printed, and takes the first', () => {
    expect(findDate('Published 2026-12-03T10:00')).toBe('2026-12-03');
    expect(findDate('OAK RIDGE, Dec. 3, 2026 — A team')).toBe('2026-12-03');
    expect(findDate('September 14, 2025 | News, updated January 2, 2026')).toBe('2025-09-14');
    expect(findDate('3 May 2026')).toBe('2026-05-03');
    expect(findDate('In 2026, 45 people may come')).toBeNull();
  });

  it('keeps an article’s title, day and paragraphs, and not the page around them', () => {
    const article = readArticle(page('Heat moves one way in a crystal'))!;
    expect(article).toMatchObject({ title: 'Heat moves one way in a crystal', date: '2026-12-03' });
    expect(article.text).toContain('A second paragraph says');
    expect(article.text).not.toContain('menu words');
    expect(readArticle('<main><h1>A page with no date or text</h1></main>')).toBeNull();
    // One site prints neither a heading nor a date in its code: the title is the page's, and the date stands over the first lines.
    const bare = `<html><head><title>Heat moves one way in a crystal | lab.gov</title></head><body><div>Menu December 1, 2020</div>${' '.repeat(3000)}<div>December 16, 2026</div><p>${paragraph}</p><p>${paragraph}Again, with other words after it this time.</p><p>${paragraph}And once more, so that there is enough to read.</p></body></html>`;
    expect(readArticle(bare)).toMatchObject({ title: 'Heat moves one way in a crystal', date: '2026-12-16' });
  });
});

describe('robots.txt', () => {
  const rules = robotsRules('User-agent: OtherBot\nDisallow: /\n\nUser-agent: *\nCrawl-delay: 10\nDisallow: /search/\nDisallow: /*.pdf$\nAllow: /search/about\nDisallow:\n');
  it('is kept: the longest rule that fits a path decides, and the wait is at least what it asks for', () => {
    expect(rules.allows('/news/one')).toBe(true);
    expect(rules.allows('/search/x')).toBe(false);
    expect(rules.allows('/search/about')).toBe(true);
    expect(rules.allows('/files/a.pdf')).toBe(false);
    expect(rules.delay).toBe(10);
  });
  it('binds this collector by its own name when a site names it, and forbids nothing when it is empty', () => {
    expect(robotsRules(`User-agent: ${AGENT.split('/')[0]}\nDisallow: /news\n\nUser-agent: *\nAllow: /`).allows('/news/one')).toBe(false);
    expect(robotsRules('').allows('/anything')).toBe(true);
  });
});

const table: LabTable = {
  about: '',
  checked: '2026-11-21',
  source: '',
  labs: [
    { id: 'one', name: 'One National Laboratory', home: 'https://www.one.gov/', news: 'https://www.one.gov/news', articles: '^/news/[^/]+$' },
    { id: 'two', name: 'Two National Laboratory', home: 'https://www.two.gov/', news: 'https://www.two.gov/news', list: 'https://www.two.gov/list?y={year}', articles: '^/story/\\d+$' },
    { id: 'shut', name: 'Shut National Laboratory', home: 'https://www.shut.gov/', news: 'https://www.shut.gov/news', articles: '^/news/[^/]+$' },
    { id: 'script', name: 'Script National Laboratory', home: 'https://www.script.gov/', news: 'https://www.script.gov/news' },
  ],
};

const site: Record<string, [number, string]> = {
  'https://www.one.gov/robots.txt': [200, 'User-agent: *\nCrawl-delay: 7\nDisallow: /news/secret-work'],
  'https://www.one.gov/news': [200, '<a href="/news/heat">Heat moves one way in a crystal</a><a href="/news/prize">Scientist wins a national prize</a><a href="/news/secret-work">Work that robots may not read</a><a href="/news/old">An old study of ice</a>'],
  'https://www.one.gov/news/heat': [200, page('Heat moves one way in a crystal')],
  'https://www.one.gov/news/old': [200, page('An old study of ice').replaceAll('2026-12-03', '2023-01-05')],
  'https://www.two.gov/robots.txt': [404, 'not found'],
  'https://www.two.gov/list?y=2026': [200, '<a href="/story/12">A battery that charges in the cold</a>'],
  'https://www.two.gov/story/12': [200, page('A battery that charges in the cold')],
  'https://www.shut.gov/robots.txt': [200, ''],
  'https://www.shut.gov/news': [403, 'no'],
};

function visitor() {
  const asked: string[] = [];
  const waits: number[] = [];
  const agents = new Set<string>();
  const fetcher = (async (url: string, init: RequestInit) => {
    asked.push(url);
    agents.add(String((init.headers as Record<string, string>)['user-agent']));
    const [status, body] = site[url] ?? [500, ''];
    const response = new Response(body, { status });
    Object.defineProperty(response, 'url', { value: url });
    return response;
  }) as unknown as typeof fetch;
  return { asked, waits, agents, options: { fetch: fetcher, wait: async (s: number) => void waits.push(s), today: '2026-12-22' } };
}

describe('collecting', () => {
  it('reads each lab’s newest articles, waits as long as the site asks, and leaves out a site that refuses', async () => {
    const v = visitor();
    const { articles, refused } = await collectArticles(table, { perLab: 5, ...v.options });
    expect(articles.map((a) => [a.lab, a.url, a.date])).toEqual([
      ['One National Laboratory', 'https://www.one.gov/news/heat', '2026-12-03'],
      ['Two National Laboratory', 'https://www.two.gov/story/12', '2026-12-03'],
    ]);
    expect(refused).toEqual([{ lab: 'Shut National Laboratory', why: 'it answered 403' }]);
    // A prize is not opened, nor what robots.txt forbids, nor a lab that lists no articles; a refusal is not tried again.
    expect(v.asked).not.toContain('https://www.one.gov/news/prize');
    expect(v.asked).not.toContain('https://www.one.gov/news/secret-work');
    expect(v.asked.filter((u) => u.includes('script.gov'))).toEqual([]);
    expect(v.asked.filter((u) => u.includes('shut.gov'))).toHaveLength(2);
    expect(v.waits.filter((s) => s === 7)).toHaveLength(3);
    expect([...v.agents]).toEqual([AGENT]);
  });

  it('does not open an article it already has', async () => {
    const v = visitor();
    const { articles } = await collectArticles(table, { perLab: 5, ...v.options, known: new Set(['https://www.one.gov/news/heat']) });
    expect(articles.map((a) => a.lab)).toEqual(['Two National Laboratory']);
    expect(v.asked).not.toContain('https://www.one.gov/news/heat');
  });
});

describe('what an article’s research is', () => {
  const article = { lab: 'One National Laboratory', url: 'https://www.one.gov/news/heat', title: 'Heat moves one way', date: '2026-12-03', text: paragraph };
  it('is asked of a small model, which sees the article and the areas of science', () => {
    const r = newsRequest('one-1', article, NEWS_AREAS, 'claude-haiku-5-5');
    expect(r.user).toContain('One National Laboratory');
    expect(r.system).toContain('energy.storage-hydrogen');
    expect(newsSystem(NEWS_AREAS)).toContain('exactly two sentences');
    // Lab research is one topic, and is divided into its areas.
    expect(NEWS_AREAS.map((a) => a.id)).toContain('energy.doe-labs.materials');
    expect(NEWS_AREAS.map((a) => a.id)).not.toContain('energy.doe-labs');
    expect(topicOfArea('energy.doe-labs.materials')).toBe('energy.doe-labs');
    expect(topicOfArea('energy.solar')).toBe('energy.solar');
  });
  it('counts only when it is research, in a known area, with school science behind it', () => {
    const reply = (json: unknown) => ({ id: 'a', step: 'news', model: 'm', at: '', outcome: 'ok' as const, text: '', json, citations: [], codeRuns: 0, usage: { input: 0, output: 0, thinking: 0, cacheWrite: 0, cacheRead: 0, searches: 0 }, batch: false, cost: 0 });
    const good = { about: 'x', research: true, summary: 'Scientists did this.  It works so.', area: 'energy.solar', concepts: ['band gap', 'photons'] };
    expect(readNews(reply(good), NEWS_AREAS)).toEqual({ summary: 'Scientists did this. It works so.', area: 'energy.solar', concepts: ['band gap', 'photons'] });
    expect(readNews(reply({ ...good, research: false }), NEWS_AREAS)).toBeNull();
    expect(readNews(reply({ ...good, concepts: ['band gap'] }), NEWS_AREAS)).toBeNull();
    expect(readNews(reply({ ...good, area: 'energy.magic' }), NEWS_AREAS)).toBeNull();
    expect(readNews({ ...reply(good), outcome: 'refused' }, NEWS_AREAS)).toBeNull();
  });
});

const slot = (id: string, topic: string): Slot => ({ id, level: 'HS', tier: 'late', kind: id.startsWith('t') ? 'tossup' : 'bonus', subject: 'energy', form: 'short_answer', skill: 'application', topic });
const item = (id: string, lab: string, area: string, date = '2026-12-01'): NewsItem => ({ id, lab, date, url: `https://x.gov/${id}`, title: id, summary: 'Two sentences. Here.', topic: topicOfArea(area), area });

describe('giving items to slots', () => {
  const items = [item('a', 'One', 'energy.solar'), item('b', 'One', 'energy.solar'), item('c', 'One', 'energy.nuclear-energy'), item('d', 'Two', 'energy.doe-labs.materials'), item('e', 'Two', 'energy.doe-labs.materials', '2026-12-09'), item('f', 'Three', 'energy.doe-labs.materials', '2026-12-10'), item('g', 'Three', 'energy.storage-hydrogen'), item('h', 'Four', 'energy.grid-transmission')];
  const byId = new Map(items.map((i) => [i.id, i]));

  it('matches topics first, and otherwise the slot takes its item’s topic, keeping areas and labs varied', () => {
    const slots = [slot('t04', 'energy.data-units'), slot('b04', 'energy.solar'), slot('t10', 'energy.doe-labs'), slot('b10', 'energy.doe-labs'), slot('t16', 'energy.data-units'), slot('b16', 'energy.fossil-fuels')];
    const out = assignNews([...slots, { ...slot('t01', 'biology.genetics'), subject: 'biology' }], items, byId);
    expect(out[6]!.newsId).toBeUndefined();
    const energy = out.slice(0, 6);
    expect(energy[1]).toMatchObject({ newsId: 'a', topic: 'energy.solar' });
    expect(new Set(energy.map((s) => s.newsId)).size).toBe(6);
    // Every slot's topic is its item's.
    for (const s of energy) expect(byId.get(s.newsId!)!.topic).toBe(s.topic);
    const labs = energy.map((s) => byId.get(s.newsId!)!.lab);
    expect(Math.max(...['One', 'Two', 'Three', 'Four'].map((l) => labs.filter((x) => x === l).length))).toBeLessThanOrEqual(2);
    const areas = energy.map((s) => byId.get(s.newsId!)!.area);
    expect(new Set(areas).size).toBeGreaterThanOrEqual(4);
    // Three items are on materials: a round takes two of them at most, the newest first.
    expect(energy.map((s) => s.newsId).filter((id) => ['d', 'e', 'f'].includes(id!)).sort()).toEqual(['e', 'f']);
  });

  it('says so when the store runs out, and counts slots that are filled already', () => {
    expect(() => assignNews([slot('t04', 'energy.solar'), slot('b04', 'energy.solar')], [items[0]!], byId)).toThrow(/no unused news item left for the Energy slot b04/);
    const kept = [{ ...slot('t04', 'energy.solar'), newsId: 'a' }, { ...slot('b04', 'energy.solar'), newsId: 'b' }];
    // Two solar questions and two from One are in the round: the next is neither.
    expect(assignNews([slot('t10', 'energy.solar')], [items[2]!, items[3]!], byId, kept)[0]).toMatchObject({ newsId: 'd', topic: 'energy.doe-labs' });
    expect(() => assignNews([slot('t10', 'energy.solar')], [items[2]!], byId, kept)).toThrow(/no unused news item/);
  });

  it('leaves out what has been used and what is too old, and lists the newest first', () => {
    const old = item('old', 'Five', 'energy.solar', '2024-01-01');
    expect(openNews([...items, old], new Set(['a', 'b']), '2026-12-22').map((i) => i.id)).toEqual(['f', 'e', 'c', 'd', 'g', 'h']);
  });
});

describe('a whole collection without the network', () => {
  it('stores the research, once, and counts it without showing it', async () => {
    const api = standIn((user) => (user.includes('battery') ? { about: 'x', research: true, summary: 'Scientists built a battery. It charges in the cold.', area: 'energy.storage-hydrogen', concepts: ['ions', 'electrolyte'] } : new Refused('unnamed')));
    const args = trialArgs({ model: 'claude-haiku-5-5', mode: 'live' }, ['--stage', 'c']);
    const v = visitor();
    const first = await collectNews(args, { ...v.options, api, perLab: 5, table });
    // Two articles were read: the model called one research, and declined the other.
    expect(first.added).toBe(1);
    expect(loadNews()).toEqual([{ id: expect.stringMatching(/^two-2026-12-03-[0-9a-f]{6}$/), lab: 'Two National Laboratory', date: '2026-12-03', url: 'https://www.two.gov/story/12', title: 'A battery that charges in the cold', summary: 'Scientists built a battery. It charges in the cold.', topic: 'energy.storage-hydrogen', area: 'energy.storage-hydrogen' }]);
    expect(newsCounts(first.open)).toEqual({ items: 1, areas: { 'energy.storage-hydrogen': 1 }, labs: { 'Two National Laboratory': 1 } });
    // A second collection opens neither article again, and pays for neither.
    const calls = api.calls;
    const w = visitor();
    expect((await collectNews(args, { ...w.options, api, perLab: 5, table })).added).toBe(0);
    expect(w.asked.filter((u) => /heat|story/.test(u))).toEqual([]);
    expect(api.calls).toBe(calls);
    expect(readFileSync(path.join(bank, 'news', 'articles.jsonl'), 'utf8').trim().split('\n')).toHaveLength(2);
    // The real table says where at least nine labs list their articles, each with a pattern that can be read.
    for (const lab of loadLabs().labs.filter((l) => l.articles)) expect(() => new RegExp(lab.articles!)).not.toThrow();
    expect(loadLabs().labs.filter((l) => l.articles).length).toBeGreaterThanOrEqual(9);
  });
});
