import { describe, expect, it } from 'vitest';
import type { PlayerModel, SkillLine } from '../core/mastery';
import type { Player } from '../core/schema';
import { graduatingClass, modelsOf, onSubTeam, profileFor, shownSubTeam, subTeamsOf, succession, topicCoverage } from './team';

function line(p: number, n: number): SkillLine {
  return { rating: 1500 + 400 * Math.log10(p / (1 - p)), p, n, correct: Math.round(p * n), interrupts: 0, interruptsCorrect: 0, medianBuzzMs: 1500, last: 0 };
}

function model(subjects: Record<string, [number, number]>, topics: Record<string, [number, number]> = {}): PlayerModel {
  return {
    subjects: Object.fromEntries(Object.entries(subjects).map(([s, [p, n]]) => [s, line(p, n)])),
    topics: Object.fromEntries(Object.entries(topics).map(([t, [p, n]]) => [t, line(p, n)])),
    observations: [],
  };
}

const NOV_2026 = new Date(2026, 10, 7).getTime();
const player = (id: string, fields: Partial<Player> = {}): Player => ({ id, name: id, role: 'member', active: true, ...fields });

describe('team views', () => {
  it('knows which class graduates this season', () => {
    expect(graduatingClass(NOV_2026)).toBe(2027);
    expect(graduatingClass(new Date(2027, 3, 1).getTime())).toBe(2027);
    expect(graduatingClass(new Date(2027, 8, 1).getTime())).toBe(2028);
  });

  it('builds cautious lineup profiles', () => {
    const p = profileFor(player('a', { primarySubject: 'biology' }), model({ biology: [0.8, 100] }));
    expect(p.tossup.biology).toBeGreaterThan(0.7);
    expect(p.bonus.biology).toBeLessThan(p.tossup.biology);
    expect(p.tossup.physics).toBe(0.15);
    expect(p.answers.biology).toBe(100);
    expect(p.buzzMs).toBeNull();
  });

  it("finds the team's best player in each topic and counts the gaps", () => {
    const models = new Map([
      ['a', model({}, { 'biology.genetics': [0.7, 10], 'physics.optics': [0.4, 2] })],
      ['b', model({}, { 'biology.genetics': [0.8, 5] })],
    ]);
    const cov = topicCoverage(models);
    const genetics = cov.find((c) => c.topicId === 'biology.genetics')!;
    expect(genetics.best!.playerId).toBe('b');
    expect(genetics.players).toBe(2);
    // Two answers are not enough to count.
    expect(cov.find((c) => c.topicId === 'physics.optics')!.best).toBeNull();
  });

  it('names who takes over a subject when its owner graduates', () => {
    const players = [
      player('senior', { primarySubject: 'physics', gradYear: 2027 }),
      player('junior', { gradYear: 2028 }),
      player('soph', { gradYear: 2029 }),
      player('bio', { primarySubject: 'biology', gradYear: 2028 }),
    ];
    const models = new Map([
      ['junior', model({ physics: [0.6, 40] })],
      ['soph', model({ physics: [0.4, 40] })],
    ]);
    const plan = succession(players, models, NOV_2026);
    const physics = plan.find((s) => s.subject === 'physics')!;
    expect(physics.leaving.map((p) => p.id)).toEqual(['senior']);
    expect(physics.successor!.player.id).toBe('junior');
    // Biology's owner stays: no successor needed.
    expect(plan.find((s) => s.subject === 'biology')!.successor).toBeNull();
    // Nobody owns math: the best staying player is suggested.
    expect(plan.find((s) => s.subject === 'math')!.successor).not.toBeNull();
  });
});

describe('sub-teams', () => {
  const ann = player('ann', { squad: 'A', primarySubject: 'physics', gradYear: 2027 });
  const abe = player('abe', { squad: 'A', gradYear: 2028 });
  const bea = player('bea', { squad: 'B', primarySubject: 'biology', gradYear: 2028 });
  const cy = player('cy', { gradYear: 2028 });
  const players = [bea, ann, cy, abe];
  const models = new Map([
    ['bea', model({ physics: [0.9, 40] }, { 'physics.optics': [0.9, 20] })],
    ['ann', model({ physics: [0.7, 40] }, { 'physics.optics': [0.5, 20] })],
    ['cy', model({ physics: [0.8, 40] }, { 'physics.optics': [0.8, 20] })],
    ['abe', model({ physics: [0.3, 40] }, { 'physics.optics': [0.6, 20] })],
  ]);

  it('lists the sub-teams in use, in order, and who is on each', () => {
    expect(subTeamsOf(players)).toEqual(['A', 'B']);
    expect(subTeamsOf([cy])).toEqual([]);
    expect(onSubTeam(players, 'A')).toEqual([ann, abe]);
    expect(onSubTeam(players, 'C')).toEqual([]);
    // "All Members" is everyone, those on no sub-team too.
    expect(onSubTeam(players, null)).toEqual(players);
  });

  it("shows what the player picked, else their own sub-team, else everyone; never one with no players", () => {
    expect(shownSubTeam(undefined, 'B', ['A', 'B'])).toBe('B');
    expect(shownSubTeam(undefined, undefined, ['A', 'B'])).toBeNull();
    expect(shownSubTeam('A', 'B', ['A', 'B'])).toBe('A');
    // "All Members" was picked: their own sub-team no longer comes first.
    expect(shownSubTeam(null, 'B', ['A', 'B'])).toBeNull();
    // The last player left C, or only a coach is on it.
    expect(shownSubTeam('C', 'B', ['A', 'B'])).toBeNull();
    expect(shownSubTeam(undefined, 'C', ['A', 'B'])).toBeNull();
    expect(shownSubTeam(undefined, 'A', [])).toBeNull();
  });

  it('keeps each sub-team’s coverage to its own players', () => {
    const optics = (subTeam: string | null) => topicCoverage(modelsOf(models, onSubTeam(players, subTeam))).find((c) => c.topicId === 'physics.optics')!;
    expect(optics('A')).toMatchObject({ best: { playerId: 'abe' }, players: 2 });
    expect(optics('B')).toMatchObject({ best: { playerId: 'bea' }, players: 1 });
    expect(optics(null)).toMatchObject({ best: { playerId: 'bea' }, players: 4 });
    expect([...modelsOf(models, players)]).toEqual([...models]);
  });

  it('finds who takes over a subject within the sub-team', () => {
    const physics = (subTeam: string | null) => {
      const on = onSubTeam(players, subTeam);
      return succession(on, modelsOf(models, on), NOV_2026).find((s) => s.subject === 'physics')!;
    };
    // Ann graduates. Bea is the strongest who stays, but she is on the other sub-team.
    expect(physics('A')).toMatchObject({ owners: [ann], leaving: [ann], successor: { player: abe } });
    expect(physics(null)).toMatchObject({ owners: [ann], leaving: [ann], successor: { player: bea } });
    expect(physics('B')).toMatchObject({ owners: [], leaving: [], successor: { player: bea } });
  });
});
