/**
 * Playing Rebound's recorded voice, fetched from its address (src/lib/voice.ts). A recording is identified by its
 * address, and is played in one of two ways:
 *
 * - `say`, in solo practice and for the samples: from its first word to its last, however long this device takes over
 *   it. The page waits for the voice (`onOver`), never the other way round.
 * - `follow`, in a match read aloud (docs/SERVER.md, "Read aloud"): in step with the server's clock, so each word comes
 *   at about the same moment on every device. It joins a reading under way, stops for an interrupt, goes on after one,
 *   and starts again for a re-read. A device that is a little behind plays slightly faster until it has caught up.
 *
 * Neither moves a recording that is playing to make up a little time. A move restarts the sound, and many devices
 * (iPads, laptops) take a quarter of a second or more over that, which puts them behind again: moved each time, they
 * play for half a second, go silent for half a second, and never catch up.
 *
 * The audio element and the fetch are passed in, so tests can use pretend ones.
 */

export interface MediaLike {
  src: string;
  currentTime: number;
  playbackRate: number;
  preservesPitch?: boolean;
  readonly paused: boolean;
  readonly ended: boolean;
  onended: ((event: Event) => unknown) | null;
  play(): Promise<void>;
  pause(): void;
}

/** A reading with a recording, as the view gives it: which recording, when it started (server time), how fast. */
export interface RecordedClock {
  key: string;
  startedAt: number;
  rate: number;
  /** The reading stopped here (server time) while someone answers an interrupt. */
  pausedAt?: number;
}

export interface ReaderOptions {
  /** The clock that `follow` keeps to (a match's server). */
  serverNow?: () => number;
  /** The sound is waiting for the player to tap or click (`unblock`): the browser asks for that, or something else paused it. */
  onBlocked?: () => void;
  /** A recording could not be fetched or played: the device reads that question another way. */
  onFailed?: (key: string) => void;
  /** `say` has said the last word of its recording. */
  onOver?: (key: string) => void;
  toUrl?: (blob: Blob) => string;
}

/** `follow`: a recording this far from the server's clock (in seconds of the recording) plays faster or slower… */
export const DRIFT_S = 0.25;
/** …by this much… */
const HURRY = 0.12;
/** …until it is this close. */
const CLOSE_S = 0.05;
/** Only one this far off is moved (its device joined late, or slept), and then not again for a while. */
const FAR_S = 2;
const MOVE_EVERY_MS = 10_000;
const CHECK_MS = 500;
/** `say`: a recording that stands still for this long will not play. */
const STUCK_MS = 5_000;
/** Recordings fetched at once when fetching ahead. */
const AHEAD = 3;

/** Three seconds of silence, as an MP3 (frames of 36 ms): see `wake`. */
export const SILENT_MP3 = `data:audio/mpeg;base64,${btoa((String.fromCharCode(0xff, 0xfb, 0x18, 0xc0) + '\0'.repeat(140)).repeat(84))}`;

export class RecordedReader {
  private readonly urls = new Map<string, Promise<string>>();
  private queue: string[] = [];
  private loading = 0;
  /** The recording in the player; null before the first one, and when it was last given silence. */
  private key: string | null = null;
  /** What is being read, if anything: a match's reading, or one recording said from start to end. */
  private clock: RecordedClock | null = null;
  private saying: { key: string } | null = null;
  private wait: ReturnType<typeof setTimeout> | null = null;
  private check: ReturnType<typeof setInterval> | null = null;
  /** The browser refused to play a match's reading: no use trying again before a tap. */
  private refused = false;

  constructor(
    private readonly media: MediaLike,
    private readonly load: (key: string) => Promise<Blob>,
    private readonly options: ReaderOptions = {},
  ) {
    media.onended = () => this.ended();
  }

  /* ---------------- fetching ---------------- */

  /** Fetches recordings ahead, a few at a time, so each is here before its question. */
  prefetch(keys: string[]): void {
    for (const key of keys) if (!this.urls.has(key) && !this.queue.includes(key)) this.queue.push(key);
    this.pump();
  }

  private pump(): void {
    while (this.loading < AHEAD && this.queue.length) {
      const key = this.queue.shift()!;
      this.loading += 1;
      this.url(key)
        .catch(() => {})
        .finally(() => {
          this.loading -= 1;
          this.pump();
        });
    }
  }

  /** Resolves once a recording is here (so its question starts only when it can be heard from the start). */
  async ready(key: string): Promise<void> {
    await this.url(key);
  }

  private url(key: string): Promise<string> {
    let url = this.urls.get(key);
    if (!url) {
      url = this.load(key).then(this.options.toUrl ?? ((blob) => URL.createObjectURL(blob)));
      // A failed fetch can be tried again later.
      url.catch(() => this.urls.delete(key));
      this.urls.set(key, url);
    }
    return url;
  }

  /** Puts a recording in the player (at its start, unless it is there already) and sets its speed. */
  private put(key: string, url: string, rate: number): void {
    if (this.key !== key) {
      this.media.src = url;
      this.key = key;
    }
    this.media.playbackRate = rate;
    this.media.preservesPitch = true;
  }

  /* ---------------- waking the sound ---------------- */

  /**
   * A question is coming: plays silence until its recording starts. Between questions a laptop saves power and
   * wireless headphones go idle, and the first moments of the next sound are lost while they wake: silence, this way,
   * and not the question's first words.
   */
  wake(): void {
    this.clearTimers();
    this.clock = null;
    this.saying = null;
    if (this.key !== null || this.media.paused) this.silence();
  }

  /** Lets the page play recordings later (Safari on iPhones and iPads asks for this): call from a tap or a click. */
  prime(): void {
    if (this.key === null && this.media.paused) this.silence();
  }

  private silence(): void {
    this.key = null;
    this.media.src = SILENT_MP3;
    this.media.play().catch(() => {});
  }

  /* ---------------- one recording, from start to end ---------------- */

  /**
   * Says a recording from its first word to its last, starting in `inMs` (silence that is playing goes on until then).
   * `onOver` tells when the last word has been said, `onFailed` that the recording cannot be fetched or will not play.
   */
  async say(key: string, rate = 1, inMs = 0): Promise<void> {
    const due = Date.now() + inMs;
    this.clearTimers();
    this.clock = null;
    if (this.key !== null) this.media.pause();
    const saying = (this.saying = { key });
    const url = await this.url(key).catch(() => null);
    if (this.saying !== saying) return;
    if (url === null) return this.fail();
    const begin = () => {
      this.put(key, url, rate);
      if (this.media.currentTime > 0) this.media.currentTime = 0;
      this.speak();
    };
    const left = due - Date.now();
    if (left > 0) this.wait = setTimeout(begin, left);
    else begin();
  }

  /** Plays on from where the recording is, and sees that it gets to its end. */
  private speak(): void {
    const saying = this.saying;
    this.media.play().catch((error: unknown) => {
      if (this.saying !== saying) return;
      const name = (error as { name?: string } | null)?.name;
      if (name === 'NotAllowedError') this.askForTap();
      // AbortError: something else stopped it before it began. If it stays stopped, the check below sees that.
      else if (name !== 'AbortError') this.fail();
    });
    let place = -1;
    let still = 0;
    this.check = setInterval(() => {
      if (this.media.ended) this.ended();
      // Paused, and not from here: a call, headphones pulled out, a pause key. A tap goes on from the same place.
      else if (this.media.paused) this.askForTap();
      else if (this.media.currentTime !== place) {
        place = this.media.currentTime;
        still = 0;
      } else if (++still * CHECK_MS >= STUCK_MS) this.fail();
    }, CHECK_MS);
  }

  /** The player has come to an end: of the recording being said, or of something else (silence, a match's reading). */
  private ended(): void {
    const saying = this.saying;
    if (!saying || saying.key !== this.key || !this.media.ended) return;
    this.clearTimers();
    this.saying = null;
    this.options.onOver?.(saying.key);
  }

  private fail(): void {
    const { key } = this.saying!;
    this.stop();
    this.options.onFailed?.(key);
  }

  private askForTap(): void {
    this.clearTimers();
    this.options.onBlocked?.();
  }

  /* ---------------- in step with a match ---------------- */

  /**
   * Follows the reading: `clock` null once it is over (a recording still playing ends by itself) or stopped. A new
   * recording, a later start (the reading goes on after an interrupt) or an earlier one (a re-read) all come down to
   * the same thing: play from where the server's clock says.
   */
  follow(clock: RecordedClock | null): void {
    const was = this.clock;
    if (!clock) {
      if (!was) return;
      if (was.pausedAt !== undefined) this.media.pause();
      this.clock = null;
      this.clearTimers();
      return;
    }
    if (was && was.key === clock.key && was.startedAt === clock.startedAt && was.pausedAt === clock.pausedAt && was.rate === clock.rate) return;
    this.clearTimers();
    this.saying = null;
    this.clock = clock;
    if (clock.pausedAt !== undefined) this.media.pause();
    else void this.start(clock);
  }

  private async start(clock: RecordedClock): Promise<void> {
    const url = await this.url(clock.key).catch(() => null);
    if (this.clock !== clock) return;
    if (url === null) return this.options.onFailed?.(clock.key);
    const begin = () => {
      this.put(clock.key, url, clock.rate);
      this.join(clock);
    };
    const wait = clock.startedAt - this.serverNow();
    if (wait > 0) this.wait = setTimeout(begin, wait);
    else begin();
  }

  private serverNow(): number {
    return (this.options.serverNow ?? Date.now)();
  }

  /** Where the recording should be now, in seconds. */
  private position(clock: RecordedClock): number {
    return Math.max(0, ((this.serverNow() - clock.startedAt) * clock.rate) / 1000);
  }

  /** Plays from where the reading is now. */
  private join(clock: RecordedClock): void {
    if (this.refused) return;
    const target = this.position(clock);
    const behind = target - this.media.currentTime;
    // Moved to join a reading well under way, or back for a re-read (from its first word). Every device hears of a
    // reading a moment after it starts: that little is made up on the way, so nobody loses the first word.
    if (behind > FAR_S || behind < -DRIFT_S) this.media.currentTime = target < 1 ? 0 : target;
    this.media.play().then(
      () => {
        if (this.clock === clock) this.keepStep(clock);
      },
      (error: unknown) => {
        if (this.clock !== clock) return;
        if ((error as { name?: string } | null)?.name === 'NotAllowedError') {
          this.refused = true;
          this.askForTap();
        } else this.options.onFailed?.(clock.key);
      },
    );
  }

  private keepStep(clock: RecordedClock): void {
    /** 1 while it plays faster to catch up, −1 while it plays slower. */
    let hurry = 0;
    let movedAt = -Infinity;
    this.check = setInterval(() => {
      if (this.clock !== clock || this.media.paused || this.media.ended) return;
      const target = this.position(clock);
      const behind = target - this.media.currentTime;
      let next = hurry;
      if (Math.abs(behind) > FAR_S && Date.now() - movedAt >= MOVE_EVERY_MS) {
        movedAt = Date.now();
        this.media.currentTime = target;
        next = 0;
      } else if (Math.abs(behind) > DRIFT_S) next = Math.sign(behind);
      else if (behind * hurry < CLOSE_S) next = 0;
      if (next !== hurry) this.media.playbackRate = clock.rate * (1 + HURRY * next);
      hurry = next;
    }, CHECK_MS);
  }

  /* ---------------- both ---------------- */

  /** The player tapped to allow sound (after `onBlocked`): go on from there, or in a match from where the reading is now. */
  unblock(): void {
    this.refused = false;
    if (this.saying) this.speak();
    else if (this.clock && this.clock.pausedAt === undefined) this.join(this.clock);
  }

  /** Silence, and forget the reading (the question changed, or the page is closing). */
  stop(): void {
    this.clearTimers();
    this.clock = null;
    this.saying = null;
    this.media.pause();
  }

  private clearTimers(): void {
    if (this.wait) clearTimeout(this.wait);
    if (this.check) clearInterval(this.check);
    this.wait = null;
    this.check = null;
  }
}
