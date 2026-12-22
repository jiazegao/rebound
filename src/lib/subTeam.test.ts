/**
 * The sub-team the Team, Stats and Lineups pages share (subTeam.ts), against the stand-in server: a choice lasts from
 * page to page, and is forgotten when the player signs out or moves to another team.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeServer } from './fakeServer';

const ANN = 'aaaaaaaaaaaaaaaa';
const BEN = 'bbbbbbbbbbbbbbbb';
const CENTRAL = 'tttttttttttttttt';
const RIVAL = 'rrrrrrrrrrrrrrrr';

let server: FakeServer;
let api: typeof import('./api');
let cloud: typeof import('./cloud');
let subTeam: typeof import('./subTeam');
let annToken: string;
let benToken: string;

async function signIn(token: string) {
  await cloud.beginSession(token);
  await cloud.settled();
}

beforeEach(async () => {
  vi.useFakeTimers();
  server = new FakeServer();
  vi.stubGlobal('fetch', server.fetch);
  annToken = server.addUser(ANN, 'Ann');
  benToken = server.addUser(BEN, 'Ben');
  server.addTeam(CENTRAL, 'Central', [
    { userId: ANN, role: 'captain' },
    { userId: BEN, role: 'member' },
  ]);
  // Fresh modules for every test: the session and the choice live in module state.
  vi.resetModules();
  api = await import('./api');
  cloud = await import('./cloud');
  api.setServerUrl('https://rebound.test');
  cloud.startCloud();
  await signIn(annToken);
  // The team pages load on demand, when the session is already running.
  subTeam = await import('./subTeam');
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('the sub-team shown', () => {
  it('is nobody’s choice until the player picks, and then stays through refreshes', async () => {
    expect(subTeam.pickedSubTeam()).toBeUndefined();
    subTeam.chooseSubTeam('B');
    expect(subTeam.pickedSubTeam()).toBe('B');
    server.teams.get(CENTRAL)!.members[1]!.squad = 'B';
    await cloud.refreshNow();
    await cloud.settled();
    expect(cloud.getSession().team!.members[1]).toMatchObject({ userId: BEN, squad: 'B' });
    expect(subTeam.pickedSubTeam()).toBe('B');
    // "All Members" is a choice too.
    subTeam.chooseSubTeam(null);
    expect(subTeam.pickedSubTeam()).toBeNull();
  });

  it('is forgotten when the player signs out, so the next one starts afresh', async () => {
    subTeam.chooseSubTeam('B');
    api.setSessionToken(null);
    cloud.endSession(null);
    expect(subTeam.pickedSubTeam()).toBeUndefined();
    await signIn(benToken);
    expect(subTeam.pickedSubTeam()).toBeUndefined();
  });

  it('is forgotten when the player is on another team', async () => {
    subTeam.chooseSubTeam('B');
    server.teams.delete(CENTRAL);
    server.addTeam(RIVAL, 'Rival', [{ userId: ANN, role: 'captain' }]);
    await cloud.reloadAccount();
    await cloud.settled();
    expect(cloud.getSession().team!.team.id).toBe(RIVAL);
    expect(subTeam.pickedSubTeam()).toBeUndefined();
  });
});
