/**
 * Which sub-team the Team, Stats and Lineups pages show: one choice for all three, so picking "B" on one of them
 * shows B on the others. Until the player picks, it is their own sub-team, or everyone if they are on none.
 *
 * The choice is kept in memory only, and belongs to the player and the team they made it on: signing out, or moving to
 * another team, forgets it.
 */
import { useSyncExternalStore } from 'react';
import { getSession, subscribeSession } from './cloud';
import { useData } from './store';
import { shownSubTeam, subTeamsOf, teamPlayers } from './team';

/** What the player picked: a sub-team, null for everyone ("All Members"), or undefined for nothing yet. */
let picked: string | null | undefined;
const listeners = new Set<() => void>();

/** Who is signed in, on which team. */
const ownerOf = (s: ReturnType<typeof getSession>): string => `${s.user?.id ?? ''}:${s.team?.team.id ?? ''}`;
// This module loads with the first team page, which can be long after sign-in: start from the session as it is.
let owner = ownerOf(getSession());

function setPicked(next: string | null | undefined): void {
  if (next === picked) return;
  picked = next;
  for (const l of listeners) l();
}

/** Signed out, or on another team now: the choice was for the one before. */
subscribeSession(() => {
  const now = ownerOf(getSession());
  if (now === owner) return;
  owner = now;
  setPicked(undefined);
});

/** Show one sub-team, or everyone (null), on every page that has the toggle. */
export function chooseSubTeam(subTeam: string | null): void {
  setPicked(subTeam);
}

/** What the player picked, or undefined. */
export function pickedSubTeam(): string | null | undefined {
  return picked;
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export interface SubTeamView {
  /** The sub-teams with players on them, in order: what there is to choose from. */
  subTeams: string[];
  /** The one to show, or null for everyone. */
  subTeam: string | null;
}

/** The sub-team this page shows (SubTeamToggle.tsx changes it). */
export function useSubTeam(): SubTeamView {
  const data = useData();
  const choice = useSyncExternalStore(subscribe, pickedSubTeam);
  const subTeams = subTeamsOf(teamPlayers(data));
  const own = data.players.find((p) => p.id === data.settings.soloPlayerId)?.squad;
  return { subTeams, subTeam: shownSubTeam(choice, own, subTeams) };
}
