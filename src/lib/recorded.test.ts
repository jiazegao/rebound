import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RecordedReader, SILENT_MP3, type MediaLike, type ReaderOptions } from './recorded';

/**
 * A pretend audio element that takes time, as real ones do: `start` ms between play() and the first sound, and `move`
 * ms of silence after a jump to another place. It runs on the tests' clock and keeps what a listener hears.
 */
function pretendPlayer({ start = 0, move = 0, seconds = 12, refuse = () => null as string | null } = {}) {
  /** Stretches of a recording that sounded: from where to where in it (seconds), and when (ms). */
  const heard: Array<{ src: string; from: number; to: number; begin: number; end: number }> = [];
  /** Jumps while it was playing. */
  const jumps: number[] = [];
  let src = '';
  let rate = 1;
  let paused = true;
  let ended = false;
  /** Where the recording last fell silent (or changed speed), and since when it has sounded from there. */
  let place = 0;
  let since: number | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending: { ok: () => void; no: (error: Error) => void } | null = null;
  const named = (name: string) => Object.assign(new Error(name), { name });
  const length = () => (src === SILENT_MP3 ? 3 : seconds);
  const now = () => (since === null ? place : Math.min(length(), place + ((Date.now() - since) / 1000) * rate));

  const rest = () => {
    clearTimeout(timer);
    if (since !== null) {
      const to = now();
      const last = heard[heard.length - 1];
      if (last && last.src === src && last.to === place && last.end === since) Object.assign(last, { to, end: Date.now() });
      else if (to > place) heard.push({ src, from: place, to, begin: since, end: Date.now() });
      place = to;
    }
    since = null;
  };
  const sound = () => {
    since = Date.now();
    pending?.ok();
    pending = null;
    timer = setTimeout(
      () => {
        rest();
        place = length();
        paused = true;
        ended = true;
        media.onended?.(new Event('ended'));
      },
      ((length() - place) / rate) * 1000,
    );
  };
  const soundIn = (ms: number) => {
    if (ms === 0) sound();
    else if (ms < Infinity) timer = setTimeout(sound, ms);
  };
  const drop = () => {
    pending?.no(named('AbortError'));
    pending = null;
  };

  const media: MediaLike = {
    get src() {
      return src;
    },
    set src(url) {
      rest();
      drop();
      [src, place, rate, paused, ended] = [url, 0, 1, true, false];
    },
    get currentTime() {
      return now();
    },
    set currentTime(to) {
      if (!paused) jumps.push(to);
      rest();
      place = to;
      ended = false;
      if (!paused) soundIn(move);
    },
    get playbackRate() {
      return rate;
    },
    set playbackRate(to) {
      const sounding = since !== null;
      rest();
      rate = to;
      if (sounding) sound();
    },
    preservesPitch: false,
    get paused() {
      return paused;
    },
    get ended() {
      return ended;
    },
    onended: null,
    play() {
      const error = refuse();
      if (error) return Promise.reject(named(error));
      if (!paused) return Promise.resolve();
      if (ended) place = 0;
      paused = false;
      ended = false;
      return new Promise((ok, no) => {
        pending = { ok, no };
        soundIn(start);
      });
    },
    pause() {
      rest();
      paused = true;
      drop();
    },
  };
  return {
    media,
    jumps,
    /** What has been heard so far of the recordings (not the silence that wakes the sound). */
    heard: () => {
      if (since !== null) {
        rest();
        sound();
      }
      return heard.filter((h) => h.src !== SILENT_MP3);
    },
    playing: () => (since === null ? null : src),
  };
}

/** Recordings by name; those in `missing` cannot be fetched. */
const loader = (missing: string[] = []) => {
  const fetched: string[] = [];
  const load = async (key: string) => {
    fetched.push(key);
    if (missing.includes(key)) throw new Error('not found');
    return new Blob([key]);
  };
  return { load, fetched };
};

const T = 1_000_000;
/** Devices as they are: a desktop, a laptop whose sound takes a moment, and one like an iPad, slowest after a jump. */
const DEVICES = [
  { name: 'a fast desktop', start: 0, move: 0 },
  { name: 'a laptop', start: 350, move: 150 },
  { name: 'an iPad', start: 500, move: 600 },
];

function reader(player: ReturnType<typeof pretendPlayer>, options: ReaderOptions = {}, load = loader().load) {
  return new RecordedReader(player.media, load, { toUrl: () => 'blob:q', ...options });
}
const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(T);
});
afterEach(() => vi.useRealTimers());

describe('saying a recording from start to end (solo practice)', () => {
  it.each(DEVICES)('$name says every word without a break, however slow it is, and tells when the last one is said', async ({ start, move }) => {
    const player = pretendPlayer({ start, move });
    const over = vi.fn();
    const r = reader(player, { onOver: over });
    void r.say('q1', 1.25);
    const lasts = start + 9600; // 12 s at 1.25 times the speed
    await pass(lasts - 1);
    expect(over).not.toHaveBeenCalled();
    await pass(1);
    expect(over.mock.calls).toEqual([['q1']]);
    expect(player.heard()).toEqual([{ src: 'blob:q', from: 0, to: 12, begin: T + start, end: T + lasts }]);
    expect(player.jumps).toEqual([]);
    expect(player.media.preservesPitch).toBe(true);
  });

  it('plays silence until the recording starts, so a sleeping sound output wakes on that and not on the first words', async () => {
    const player = pretendPlayer({ start: 200 });
    const over = vi.fn();
    const r = reader(player, { onOver: over });
    r.wake();
    await pass(500);
    expect(player.playing()).toBe(SILENT_MP3);
    void r.say('q1', 1, 1000);
    await pass(999);
    expect(player.playing()).toBe(SILENT_MP3);
    await pass(301);
    expect(player.playing()).toBe('blob:q');
    expect(player.heard()[0]).toMatchObject({ from: 0, begin: T + 1700 });
    // The end of the silence is not the end of a recording that is still to come.
    r.wake();
    void r.say('q1', 1, 5000);
    await pass(4000);
    expect(over).not.toHaveBeenCalled();
  });

  it('waits for a tap when the browser will not play, then says the recording from its first word', async () => {
    let refuse: string | null = 'NotAllowedError';
    const player = pretendPlayer({ refuse: () => refuse });
    const [blocked, over] = [vi.fn(), vi.fn()];
    const r = reader(player, { onBlocked: blocked, onOver: over });
    void r.say('q1');
    await pass(20_000);
    expect(blocked).toHaveBeenCalledTimes(1);
    expect(over).not.toHaveBeenCalled();
    refuse = null;
    r.unblock();
    await pass(12_000);
    expect(player.heard()).toMatchObject([{ from: 0, to: 12 }]);
    expect(over).toHaveBeenCalledTimes(1);
  });

  it('paused by something else (a call, headphones pulled out), waits for a tap and goes on from the same word', async () => {
    const player = pretendPlayer();
    const [blocked, over] = [vi.fn(), vi.fn()];
    const r = reader(player, { onBlocked: blocked, onOver: over });
    void r.say('q1');
    await pass(3200);
    player.media.pause();
    await pass(5000);
    expect(blocked).toHaveBeenCalledTimes(1);
    r.unblock();
    await pass(8800);
    expect(player.heard()).toMatchObject([
      { from: 0, to: 3.2 },
      { from: 3.2, to: 12 },
    ]);
    expect(over).toHaveBeenCalledTimes(1);
  });

  it('paused before its first word, waits for a tap too', async () => {
    const player = pretendPlayer({ start: 600 });
    const [blocked, failed] = [vi.fn(), vi.fn()];
    const r = reader(player, { onBlocked: blocked, onFailed: failed });
    void r.say('q1');
    await pass(200);
    player.media.pause();
    await pass(5000);
    expect(blocked).toHaveBeenCalledTimes(1);
    expect(failed).not.toHaveBeenCalled();
    r.unblock();
    await pass(2600);
    expect(player.heard()).toMatchObject([{ from: 0, to: 2 }]);
  });

  it('gives up on a recording that never gets going, or that the device cannot play, so its question shows as text', async () => {
    for (const player of [pretendPlayer({ start: Infinity }), pretendPlayer({ refuse: () => 'NotSupportedError' })]) {
      const [failed, over] = [vi.fn(), vi.fn()];
      void reader(player, { onFailed: failed, onOver: over }).say('q1');
      await pass(6000);
      expect(failed.mock.calls).toEqual([['q1']]);
      await pass(20_000);
      expect(over).not.toHaveBeenCalled();
    }
  });

  it('forgets a recording that was stopped, or that another took the place of', async () => {
    const player = pretendPlayer();
    const over = vi.fn();
    const r = reader(player, { onOver: over });
    void r.say('q1');
    await pass(2000);
    r.stop();
    expect(player.media.paused).toBe(true);
    await pass(20_000);
    expect(over).not.toHaveBeenCalled();
    void r.say('q2');
    await pass(2000);
    void r.say('q3');
    await pass(12_000);
    expect(over.mock.calls).toEqual([['q3']]);
  });

  it('says the same recording again from its start (the sample, played twice)', async () => {
    const player = pretendPlayer();
    const over = vi.fn();
    const r = reader(player, { onOver: over });
    r.prime();
    void r.say('sample');
    await pass(12_000);
    r.prime();
    void r.say('sample');
    await pass(12_000);
    expect(player.heard()).toMatchObject([
      { from: 0, to: 12 },
      { from: 0, to: 12 },
    ]);
    expect(over).toHaveBeenCalledTimes(2);
  });
});

describe('playing a recording in step with the server (a match)', () => {
  it('starts when the reading starts, at the match’s speed with the pitch kept', async () => {
    const player = pretendPlayer();
    reader(player).follow({ key: 'q1', startedAt: T + 2000, rate: 1.25 });
    await pass(1999);
    expect(player.heard()).toEqual([]);
    await pass(1001);
    expect(player.heard()).toMatchObject([{ from: 0, to: 1.25, begin: T + 2000 }]);
    expect(player.media.playbackRate).toBe(1.25);
    expect(player.media.preservesPitch).toBe(true);
  });

  it.each(DEVICES)('$name loses no word at the start, is never moved for a small delay, and catches up', async ({ start, move }) => {
    const player = pretendPlayer({ start, move, seconds: 30 });
    // Word of a reading reaches a device a moment after it starts.
    reader(player).follow({ key: 'q1', startedAt: T - 150, rate: 1.33 });
    await pass(10_000);
    expect(player.jumps).toEqual([]);
    expect(player.heard()).toHaveLength(1);
    expect(player.heard()[0]).toMatchObject({ from: 0, begin: T + start });
    const target = 10.15 * 1.33;
    expect(Math.abs(player.media.currentTime - target)).toBeLessThan(0.25);
    // Caught up, it plays at the match's speed again.
    expect(player.media.playbackRate).toBe(1.33);
  });

  it('joins a reading under way at the right place, stops at an interrupt and goes on from there, and starts over for a re-read', async () => {
    const player = pretendPlayer();
    const r = reader(player);
    const startedAt = T - 3000;
    r.follow({ key: 'q1', startedAt, rate: 1 });
    await pass(1500);
    expect(player.heard()).toMatchObject([{ from: 3, to: 4.5 }]);
    // An interrupt at 4.5 s: it stops.
    r.follow({ key: 'q1', startedAt, rate: 1, pausedAt: Date.now() });
    expect(player.media.paused).toBe(true);
    // Ten seconds later the reading goes on: the server moved its start by the pause.
    await pass(10_000);
    r.follow({ key: 'q1', startedAt: startedAt + 10_000, rate: 1 });
    await pass(1000);
    expect(player.heard()).toMatchObject([{ from: 3 }, { from: 4.5, to: 5.5 }]);
    // A re-read starts from the first word, even heard of a moment late.
    r.follow({ key: 'q1', startedAt: Date.now() - 200, rate: 1 });
    await pass(1000);
    expect(player.heard()[2]).toMatchObject({ from: 0, to: 1 });
  });

  it('moves a device that is far behind (it slept), once, and not again at once', async () => {
    let ahead = 0;
    const player = pretendPlayer({ start: 500, move: 600, seconds: 60 });
    reader(player, { serverNow: () => Date.now() + ahead }).follow({ key: 'q1', startedAt: T, rate: 1 });
    await pass(3000);
    ahead = 8000;
    await pass(9000);
    expect(player.jumps).toHaveLength(1);
    ahead = 16_000;
    await pass(500);
    expect(player.jumps).toHaveLength(1);
    await pass(1500);
    expect(player.jumps).toHaveLength(2);
  });

  it('waits for a tap when the browser will not play, then plays from where the reading is', async () => {
    let refuse: string | null = 'NotAllowedError';
    const player = pretendPlayer({ refuse: () => refuse });
    const blocked = vi.fn();
    const r = reader(player, { onBlocked: blocked });
    r.follow({ key: 'q1', startedAt: T, rate: 1 });
    await pass(5000);
    expect(blocked).toHaveBeenCalledTimes(1);
    refuse = null;
    r.unblock();
    await pass(1000);
    expect(player.heard()).toMatchObject([{ from: 5, to: 6 }]);
  });

  it('goes on as usual after a sample that something else paused', async () => {
    const player = pretendPlayer();
    const r = reader(player);
    void r.say('sample');
    await pass(1000);
    player.media.pause();
    await pass(2000);
    r.wake();
    r.follow({ key: 'q1', startedAt: Date.now() + 1000, rate: 1 });
    await pass(3000);
    expect(player.heard()).toMatchObject([
      { from: 0, to: 1 },
      { from: 0, to: 2 },
    ]);
  });

  it('a tap that allows sound keeps a reading whose recording is still on its way', async () => {
    const player = pretendPlayer();
    let arrive = (_: Blob) => {};
    const r = reader(player, {}, () => new Promise<Blob>((ok) => (arrive = ok)));
    r.follow({ key: 'q1', startedAt: T, rate: 1 });
    r.prime();
    await pass(300);
    arrive(new Blob(['q1']));
    await pass(1000);
    expect(player.heard()).toMatchObject([{ from: 0, begin: T + 300 }]);
  });

  it('lets a recording end by itself once the reading is over', async () => {
    const player = pretendPlayer({ start: 500 });
    const r = reader(player);
    r.follow({ key: 'q1', startedAt: T, rate: 1 });
    await pass(12_000);
    r.follow(null);
    await pass(2000);
    expect(player.heard()).toMatchObject([{ from: 0, to: 12 }]);
  });
});

describe('fetching recordings', () => {
  it('says when a recording cannot be fetched, so the device reads that question another way', async () => {
    const failed = vi.fn();
    const r = reader(pretendPlayer(), { onFailed: failed }, loader(['missing']).load);
    r.follow({ key: 'missing', startedAt: T, rate: 1 });
    await pass(0);
    expect(failed.mock.calls).toEqual([['missing']]);
    void r.say('missing');
    await pass(0);
    expect(failed).toHaveBeenCalledTimes(2);
  });

  it('fetches recordings ahead, a few at a time, each once', async () => {
    const { load, fetched } = loader();
    const r = reader(pretendPlayer(), {}, load);
    r.prefetch(['a', 'b', 'c', 'd', 'e']);
    expect(fetched).toEqual(['a', 'b', 'c']);
    await pass(0);
    expect(fetched).toEqual(['a', 'b', 'c', 'd', 'e']);
    r.prefetch(['a', 'e']);
    r.follow({ key: 'a', startedAt: T, rate: 1 });
    await pass(0);
    expect(fetched).toEqual(['a', 'b', 'c', 'd', 'e']);
  });
});
