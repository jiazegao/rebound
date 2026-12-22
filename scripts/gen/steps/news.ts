/**
 * Reading a lab's news article (plan step 2, for Energy): a small model says whether it reports research and, if it
 * does, what the research is, in two sentences of its own. The writer is shown those two sentences and never the
 * article, so no wording of the page can reach a question, and the summary has to stand on its own.
 */
import type { ModelReply, ModelRequest } from '../llm';
import type { Article } from '../news';
import { promptVersion } from './show';

export interface NewsReading {
  /** Two sentences on the research, in the model's own words. */
  summary: string;
  /** The area's id (news.ts, NEWS_AREAS). */
  area: string;
  /** Ordinary science a student could be asked about that stands behind the research. */
  concepts: string[];
}

/** An item with fewer pieces of school science behind it gives a writer nothing to ask about. */
export const CONCEPTS_NEEDED = 2;

export const newsSystem = (areas: ReadonlyArray<{ id: string; name: string }>) => `You read news articles from the U.S. Department of Energy's national laboratories for people who write science questions for high school students. Such a question opens with one sentence about a laboratory's research ("Scientists at Oak Ridge National Laboratory are studying…") and then asks an ordinary science question about the science behind it. You are given one article and the laboratory whose page it is on. Say what its research is.

What counts as research: the laboratory's own scientists studied, measured, discovered, designed, built or tested something, alone or with others. These are not research, even when they mention some: an award, a new position, a visit, an anniversary, a contract or a round of funding, a student program, an opening ceremony, a list of the year's highlights, an opinion.

Reply with:
- about: one sentence saying what the article is mainly about.
- research: true or false.
- summary: when it is research, exactly two sentences. The first says what scientists at this laboratory did or are doing. The second says how it works, what they found or why it matters, naming the science. Use only what the article states, in your own words: do not copy its phrases. Leave out people's names, dates, amounts of money and the names of partner institutions. Say nothing the article only hopes for as if it had happened. When people from somewhere else did the work with this laboratory's machines, say so: "Scientists using the Advanced Photon Source at Argonne National Laboratory…". When it is not research, an empty string.
- area: the one area below that fits best, by the science the research rests on.
- concepts: three to six pieces of ordinary high school biology, chemistry, physics, earth science or mathematics that stand behind the research, each a few words ("band gap of a semiconductor", "neutron capture"). Leave out anything only a specialist would know. When it is not research, an empty list.

The areas:
${areas.map((a) => `- ${a.id}: ${a.name}`).join('\n')}`;

export const newsSchema = (areas: ReadonlyArray<{ id: string }>) => ({
  type: 'object',
  additionalProperties: false,
  required: ['about', 'research', 'summary', 'area', 'concepts'],
  properties: {
    about: { type: 'string' },
    research: { type: 'boolean' },
    summary: { type: 'string' },
    area: { type: 'string', enum: areas.map((a) => a.id) },
    concepts: { type: 'array', items: { type: 'string' } },
  },
});

export const newsPrompt = (areas: ReadonlyArray<{ id: string; name: string }>) => promptVersion(newsSystem(areas));

export function newsRequest(id: string, article: Article, areas: ReadonlyArray<{ id: string; name: string }>, model: string): ModelRequest {
  const user = `<laboratory>\n${article.lab}\n</laboratory>\n\n<article published="${article.date}">\n${article.title}\n\n${article.text}\n</article>`;
  return { id, step: 'news', model, effort: 'low', system: newsSystem(areas), user, schema: newsSchema(areas), maxTokens: 2000 };
}

/** The reading, or null when the article is not research a question could be written from, or the reply is not one. */
export function readNews(reply: ModelReply, areas: ReadonlyArray<{ id: string }>): NewsReading | null {
  if (reply.outcome !== 'ok') return null;
  const r = reply.json as Record<string, unknown> | undefined;
  const text = (v: unknown) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '');
  const concepts = Array.isArray(r?.concepts) ? r.concepts.map(text).filter(Boolean) : [];
  if (!r || r.research !== true || !text(r.summary) || concepts.length < CONCEPTS_NEEDED || !areas.some((a) => a.id === r.area)) return null;
  return { summary: text(r.summary), area: String(r.area), concepts };
}
