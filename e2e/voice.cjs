/*
 * A stand-in for Rebound's published voice in the browser tests (scripts/voice/README.md, "6. Publish"): the site's
 * index of the recordings and the voice Workers, served to the test's pages without any network. Each recording is
 * silent, as long as e2e/voice-fixture.mts says, with the headers the real Workers send.
 */
const { execFileSync } = require('child_process');
const path = require('path');

const HOSTS = ['https://voice-1.rebound.test', 'https://voice-2.rebound.test'];

/** The index and recordings for the fixture set; `unrecorded`: question ids left without a recording. */
function standInVoice({ unrecorded = [] } = {}) {
  const tsx = path.join(__dirname, '..', 'node_modules', 'tsx', 'dist', 'cli.mjs');
  const out = execFileSync(process.execPath, [tsx, path.join(__dirname, 'voice-fixture.mts'), JSON.stringify({ hosts: HOSTS, unrecorded })], {
    encoding: 'utf8',
  });
  return JSON.parse(out);
}

/** Silent MPEG-1 Layer III frames (32 kbit/s, 32 kHz, mono), 36 ms each. */
function silentMp3(ms) {
  const frame = Buffer.alloc(144);
  Buffer.from([0xff, 0xfb, 0x18, 0xc0]).copy(frame);
  return Buffer.concat(new Array(Math.max(1, Math.round(ms / 36))).fill(frame));
}

/**
 * Serves the stand-in to every page of `context`. `reachable: false` makes the voice unreachable instead (the index
 * cannot be fetched), as on a device that is offline or whose network blocks the voice.
 */
async function useStandInVoice(context, voice, { reachable = true } = {}) {
  const served = [];
  await context.route('**/data/voice/index.json', (r) => (reachable ? r.fulfill({ json: voice.index }) : r.fulfill({ status: 404, body: 'Not found' })));
  await context.route('**/data/voice/doe-hs-99.json', (r) => r.fulfill({ json: voice.set }));
  for (const host of HOSTS) {
    await context.route(`${host}/**`, (r) => {
      const key = (/\/([0-9a-f]{40})\.mp3/.exec(r.request().url()) || [])[1];
      const ms = key && voice.lengths[key];
      served.push(r.request().url());
      if (!ms) return r.fulfill({ status: 404, body: 'Not found', headers: { 'Access-Control-Allow-Origin': '*' } });
      return r.fulfill({
        status: 200,
        body: silentMp3(ms),
        headers: { 'Content-Type': 'audio/mpeg', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=31536000, immutable' },
      });
    });
  }
  return served;
}

/**
 * Makes a page's audio elements as slow as those of some real devices (runs in the page, before anything else):
 * `start` ms pass between play() and the first sound, and `move` ms of silence follow a jump to another place. An iPad
 * takes about half a second over either. window.__sound counts the jumps of recordings that were playing, and the
 * recordings that got to their end.
 */
function slowSound({ start, move }) {
  const P = HTMLMediaElement.prototype;
  const { play, pause } = P;
  const time = Object.getOwnPropertyDescriptor(P, 'currentTime');
  const stopped = Object.getOwnPropertyDescriptor(P, 'paused');
  const source = Object.getOwnPropertyDescriptor(P, 'src');
  const states = new WeakMap();
  /** Whether an element should be playing, where it is being moved to, and the timer of whichever it is waiting for. */
  const of = (el) => {
    if (!states.has(el)) {
      states.set(el, { on: false, to: null, timer: 0 });
      el.addEventListener('ended', () => {
        of(el).on = false;
        if (el.src.startsWith('blob:')) window.__sound.ended += 1;
      });
    }
    return states.get(el);
  };
  window.__sound = { jumps: 0, ended: 0 };
  P.play = function () {
    const s = of(this);
    s.on = true;
    clearTimeout(s.timer);
    return new Promise((ok, no) => {
      s.timer = setTimeout(() => (s.on ? play.call(this).then(ok, no) : no(new DOMException('Stopped', 'AbortError'))), start);
    });
  };
  P.pause = function () {
    const s = of(this);
    clearTimeout(s.timer);
    Object.assign(s, { on: false, to: null });
    return pause.call(this);
  };
  Object.defineProperty(P, 'src', {
    ...source,
    set(url) {
      const s = of(this);
      clearTimeout(s.timer);
      Object.assign(s, { on: false, to: null });
      source.set.call(this, url);
    },
  });
  Object.defineProperty(P, 'paused', {
    ...stopped,
    get() {
      return !of(this).on;
    },
  });
  Object.defineProperty(P, 'currentTime', {
    ...time,
    get() {
      return of(this).to ?? time.get.call(this);
    },
    set(to) {
      const s = of(this);
      if (!s.on || stopped.get.call(this)) return time.set.call(this, to);
      window.__sound.jumps += 1;
      pause.call(this);
      time.set.call(this, to);
      s.to = to;
      s.timer = setTimeout(() => {
        s.to = null;
        if (s.on) play.call(this).catch(() => {});
      }, move);
    },
  });
}

module.exports = { HOSTS, standInVoice, useStandInVoice, slowSound };
