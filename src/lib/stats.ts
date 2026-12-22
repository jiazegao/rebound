/** Player and team statistics, derived from logged games and solo practice. */
import type { LogEntry, MatchState, TeamIdx } from '../core/rules/engine';
import { CORE_SUBJECTS, type Subject } from '../core/schema';
import type { AppData, GameRecord } from './store';

export { gameState } from '../core/games';
import { gameState } from '../core/games';

export interface SubjectLine {
  attempts: number;
  correct: number;
}

export interface PlayerLine {
  playerId: string;
  games: number;
  tossupAttempts: number;
  tossupCorrect: number;
  interrupts: number;
  interruptCorrect: number;
  faults: { incorrect: number; blurt: number; stall: number; communication: number };
  /** Points the player's faults on interrupts handed to the other team (or cost their own team). */
  penaltyPoints: number;
  /** Buzz times (ms after the reading ended) on correct, non-interrupt answers. */
  correctLatencies: number[];
  bySubject: Partial<Record<Subject, SubjectLine>>;
  bonusesHeard: number;
  bonusesCorrect: number;
  soloAnswered: number;
  soloCorrect: number;
  /** Toss-ups answered after the other team got it wrong. */
  rebounds: { attempts: number; correct: number };
}

function emptyLine(playerId: string): PlayerLine {
  return {
    playerId,
    games: 0,
    tossupAttempts: 0,
    tossupCorrect: 0,
    interrupts: 0,
    interruptCorrect: 0,
    faults: { incorrect: 0, blurt: 0, stall: 0, communication: 0 },
    penaltyPoints: 0,
    correctLatencies: [],
    bySubject: {},
    bonusesHeard: 0,
    bonusesCorrect: 0,
    soloAnswered: 0,
    soloCorrect: 0,
    rebounds: { attempts: 0, correct: 0 },
  };
}

function addLog(lines: Map<string, PlayerLine>, game: GameRecord, log: LogEntry[]): void {
  // Teams that already answered each toss-up wrong, to recognize rebounds.
  const wrongBy = new Map<number, Set<number>>();
  for (const entry of log) {
    if (entry.kind === 'tossup') {
      const line = lines.get(entry.playerId) ?? emptyLine(entry.playerId);
      lines.set(entry.playerId, line);
      const subject = game.pairs[entry.pairIndex]?.subject;
      const wrongTeams = wrongBy.get(entry.pairIndex) ?? new Set<number>();
      if (wrongTeams.has(entry.team === 0 ? 1 : 0)) {
        line.rebounds.attempts += 1;
        if (entry.result === 'correct') line.rebounds.correct += 1;
      }
      if (entry.result !== 'correct') wrongBy.set(entry.pairIndex, wrongTeams.add(entry.team));
      line.tossupAttempts += 1;
      if (entry.interrupt) line.interrupts += 1;
      if (entry.result === 'correct') {
        line.tossupCorrect += 1;
        if (entry.interrupt) line.interruptCorrect += 1;
        else if (entry.latencyMs !== null) line.correctLatencies.push(entry.latencyMs);
      } else {
        line.faults[entry.result] += 1;
        line.penaltyPoints += Math.abs(entry.points[0] + entry.points[1]);
      }
      if (subject) {
        const s = (line.bySubject[subject] ??= { attempts: 0, correct: 0 });
        s.attempts += 1;
        if (entry.result === 'correct') s.correct += 1;
      }
    } else if (entry.kind === 'bonus') {
      for (const playerId of game.teams[entry.team].playerIds) {
        const line = lines.get(playerId) ?? emptyLine(playerId);
        lines.set(playerId, line);
        line.bonusesHeard += 1;
        if (entry.result === 'correct') line.bonusesCorrect += 1;
      }
    }
  }
}

/** Stats for every player across all logged games and solo practice. */
export function playerLines(data: AppData): PlayerLine[] {
  const lines = new Map<string, PlayerLine>();
  for (const p of data.players) lines.set(p.id, emptyLine(p.id));
  for (const game of data.games) {
    const state = gameState(game);
    if (!state) continue;
    for (const id of new Set(game.teams.flatMap((t) => t.playerIds))) {
      const line = lines.get(id) ?? emptyLine(id);
      lines.set(id, line);
      line.games += 1;
    }
    addLog(lines, game, state.log);
  }
  for (const a of data.attempts) {
    const line = lines.get(a.playerId) ?? emptyLine(a.playerId);
    lines.set(a.playerId, line);
    line.soloAnswered += 1;
    if (a.correct) line.soloCorrect += 1;
  }
  return [...lines.values()];
}

/** Stats for the players in one game. */
export function gameLines(game: GameRecord, state: MatchState): PlayerLine[] {
  const lines = new Map<string, PlayerLine>();
  for (const id of game.teams.flatMap((t) => t.playerIds)) lines.set(id, { ...emptyLine(id), games: 1 });
  addLog(lines, game, state.log);
  return [...lines.values()];
}

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** Bonus conversion for each team in a game. */
export function bonusLines(state: MatchState): Array<{ heard: number; correct: number }> {
  const lines = [
    { heard: 0, correct: 0 },
    { heard: 0, correct: 0 },
  ];
  for (const entry of state.log) {
    if (entry.kind !== 'bonus') continue;
    lines[entry.team].heard += 1;
    if (entry.result === 'correct') lines[entry.team].correct += 1;
  }
  return lines;
}

export const STAT_SUBJECTS = CORE_SUBJECTS;

/* ---------------- uncertainty and trends ---------------- */

/** True when a rate rests on too few answers to compare players (fewer than 10). */
export function fewAnswers(n: number): boolean {
  return n < 10;
}

/** Net points per interrupt: +4 for a right one, −4 (given to the other team) for a wrong one. */
export function netPerInterrupt(line: Pick<PlayerLine, 'interrupts' | 'interruptCorrect'>): number | null {
  if (line.interrupts === 0) return null;
  const wrong = line.interrupts - line.interruptCorrect;
  return (4 * line.interruptCorrect - 4 * wrong) / line.interrupts;
}

export interface WeekLine {
  /** Monday of the week, "YYYY-MM-DD". */
  week: string;
  games: number;
  tossupsRead: number;
  tossupsAnswered: number;
  bonusesHeard: number;
  bonusesCorrect: number;
  wrongInterrupts: number;
  points: number;
}

function mondayOf(t: number): string {
  const d = new Date(t);
  const day = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - day);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * The sides of a game any of these players sat on: none, one, or both if they were split up. Substitutes count too
 * (lineups change only before a half or a tiebreaker starts, Rule 8-1).
 */
export function sidesPlayed(game: GameRecord, playerIds: ReadonlySet<string>): TeamIdx[] {
  const lineups = [game.teams[0].playerIds, game.teams[1].playerIds];
  const played = [false, false];
  for (const e of game.events) {
    if (e.type === 'set_lineup') lineups[e.team] = e.playerIds;
    else if (e.type === 'start' || e.type === 'start_half' || e.type === 'start_tiebreak') {
      lineups.forEach((ids, side) => (played[side] ||= ids.some((id) => playerIds.has(id))));
    }
  }
  return ([0, 1] as const).filter((side) => played[side]);
}

/**
 * Finished practice games week by week: how much got answered, bonus conversion, wrong interrupts, points. With
 * `playerIds` (a sub-team's), only the games they played in, and only the side they sat on.
 */
export function weeklyTrend(data: AppData, playerIds?: ReadonlySet<string>): WeekLine[] {
  const weeks = new Map<string, WeekLine>();
  for (const game of data.games) {
    if (game.status !== 'finished') continue;
    const sides: TeamIdx[] = playerIds ? sidesPlayed(game, playerIds) : [0, 1];
    if (sides.length === 0) continue;
    const state = gameState(game);
    if (!state) continue;
    const key = mondayOf(new Date(game.createdAt).getTime());
    const w = weeks.get(key) ?? { week: key, games: 0, tossupsRead: 0, tossupsAnswered: 0, bonusesHeard: 0, bonusesCorrect: 0, wrongInterrupts: 0, points: 0 };
    weeks.set(key, w);
    w.games += 1;
    for (const side of sides) w.points += state.scores[side];
    const answered = new Set<number>();
    const read = new Set<number>();
    for (const e of state.log) {
      if (e.kind === 'tossup') {
        // Both sides hear every toss-up, so all of them count as read.
        read.add(e.pairIndex);
        if (!sides.includes(e.team)) continue;
        if (e.result === 'correct') answered.add(e.pairIndex);
        if (e.interrupt && e.result !== 'correct') w.wrongInterrupts += 1;
      } else if (e.kind === 'tossup_dead') read.add(e.pairIndex);
      else if (e.kind === 'bonus' && sides.includes(e.team)) {
        w.bonusesHeard += 1;
        if (e.result === 'correct') w.bonusesCorrect += 1;
      }
    }
    w.tossupsRead += read.size;
    w.tossupsAnswered += answered.size;
  }
  return [...weeks.values()].sort((a, b) => b.week.localeCompare(a.week));
}
