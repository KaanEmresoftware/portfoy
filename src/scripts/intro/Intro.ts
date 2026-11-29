import { gsap } from 'gsap';
import { query } from '../dom';
import { reducedMotion } from '../motion';
import { BinaryRain } from './BinaryRain';
import { Cursor } from './cursor';
import { decode } from './decode';
import { startGrain } from './grain';
import { type TextEffect, typewriter } from './typewriter';

export const INTRO_SCALE = 2;
export const INTRO_TIMING = {
  rainIn: 250,
  typeStart: 200,
  typeEnd: 950,
  decodeEnd: 1350,
  holdEnd: 1600,
  exit: 400,
  handover: 200,
  reduced: { in: 300, holdEnd: 1200, exit: 300 },
  skipExit: 250,
} as const;
const SAFETY_MS = 8000;
const SKIP_EVENTS = ['keydown', 'pointerdown', 'touchstart', 'wheel'] as const;

const seconds = (ms: number): number => (ms * INTRO_SCALE) / 1000;

type Mode = 'full' | 'reduced' | 'none';

function pickMode(): Mode {
  if (new URLSearchParams(location.search).get('intro') === '0') return 'none';
  return reducedMotion ? 'reduced' : 'full';
}

export interface LoadStep {
  kb: number;
  run(): void | Promise<void>;
}

const pause = (ms: number): Promise<void> => new Promise((resolve) => window.setTimeout(resolve, ms));

export class Intro {
  readonly handover: Promise<void>;
  readonly finished: Promise<void>;

  private readonly mode = pickMode();
  private readonly root = query('#intro');
  private readonly stage = query('#intro-stage');
  private readonly block = query('#intro-block');
  private readonly lines = [query('#intro-line-1'), query('#intro-line-2')] as const;
  private readonly cursor = new Cursor(query('#intro-cursor'));
  private readonly progressLine = query('#intro-progress');
  private readonly progressFill = query('#intro-progress > div');
  private readonly canvas = query<HTMLCanvasElement>('#intro-rain');
  private rain: BinaryRain | null = null;
  private effects: [TextEffect, TextEffect] | null = null;
  private timeline: gsap.core.Timeline | null = null;
  private exitTimeline: gsap.core.Timeline | null = null;
  private pushIn: gsap.core.Tween | null = null;
  private stopGrain: (() => void) | null = null;
  private skipped = false;
  private loaded = false;
  private waiting = false;
  private safety = 0;
  private resolveHandover!: () => void;
  private resolveFinished!: () => void;

  constructor() {
    this.handover = new Promise((resolve) => (this.resolveHandover = resolve));
    this.finished = new Promise((resolve) => (this.resolveFinished = resolve));
    query('#content').inert = true;
    this.root.style.animation = 'none';
    if (this.mode === 'none') this.root.remove();
    else for (const type of SKIP_EVENTS) window.addEventListener(type, this.skip, { passive: true });
  }

  async play(): Promise<void> {
    this.safety = window.setTimeout(() => this.giveUp(), SAFETY_MS);
    if (this.mode === 'none') return;
    await Promise.race([
      Promise.all(['500', '800'].map((weight) => document.fonts.load(`${weight} 1em "JetBrains Mono"`, 'AĞÜŞİÖÇ'))),
      pause(300),
    ]);
    gsap.ticker.lagSmoothing(100, 33);
    document.addEventListener('visibilitychange', this.onVisibility);

    this.timeline = gsap.timeline({ onComplete: () => this.gate() });
    if (this.mode === 'full') this.buildFull(this.timeline);
    else this.buildReduced(this.timeline);
    if (this.skipped) this.jumpToEnd();
  }

  async load(steps: LoadStep[]): Promise<void> {
    const total = steps.reduce((sum, step) => sum + step.kb, 0);
    let done = 0;
    for (const step of steps) {
      try {
        await step.run();
      } catch (error) {
        console.warn('A loading step failed', error);
      }
      done += step.kb;
      gsap.set(this.progressFill, { scaleX: done / total });
      await pause(32);
    }
    this.assetsReady();
  }

  private buildFull(timeline: gsap.core.Timeline): void {
    const t = INTRO_TIMING;
    this.effects = [
      typewriter(this.lines[0], t.typeEnd - t.typeStart),
      decode(this.lines[1], t.decodeEnd - t.typeEnd),
    ];
    this.renderText(0);
    this.createRain();
    this.rain!.start();

    timeline
      .to(this.canvas, { opacity: 1, duration: seconds(t.rainIn), ease: 'power1.out' }, 0)
      .set(['#intro-prompt', this.cursor.element], { opacity: 1 }, seconds(t.typeStart))
      .to(this.rain, { speedMul: 0.4, duration: seconds(t.holdEnd - t.decodeEnd) }, seconds(t.decodeEnd))
      .set({}, {}, seconds(t.holdEnd))
      .eventCallback('onUpdate', () => this.renderText((timeline.time() * 1000) / INTRO_SCALE));
    const quarter = (t.holdEnd - t.decodeEnd) / 4;
    [0, 1, 0, 1].forEach((opacity, i) => timeline.set(this.cursor.element, { opacity }, seconds(t.decodeEnd + quarter * (i + 1))));

    this.pushIn = gsap.fromTo(this.stage, { scale: 1 }, { scale: 1.045, duration: seconds(t.holdEnd + t.exit), ease: 'none' });
    this.stopGrain = startGrain(query('#intro-grain'));
  }

  private buildReduced(timeline: gsap.core.Timeline): void {
    this.createRain();
    gsap.set(this.canvas, { opacity: 0.5 });
    gsap.set('#intro-prompt', { opacity: 1 });
    const t = INTRO_TIMING.reduced;
    timeline.fromTo(this.block, { opacity: 0 }, { opacity: 1, duration: t.in / 1000 }, 0).set({}, {}, t.holdEnd / 1000);
  }

  private createRain(): void {
    this.rain = new BinaryRain(this.canvas, () => this.block.getBoundingClientRect());
  }

  private renderText(ms: number): void {
    if (!this.effects) return;
    const [typed, name] = this.effects;
    typed.render(ms - INTRO_TIMING.typeStart);
    name.render(ms - INTRO_TIMING.typeEnd);
    const line = ms < INTRO_TIMING.typeEnd ? 0 : 1;
    this.cursor.moveTo(this.lines[line], this.effects[line].head);
  }

  private readonly skip = (): void => {
    if (this.skipped || this.waiting || this.exitTimeline) return;
    this.skipped = true;
    if (this.timeline) this.jumpToEnd();
  };

  private jumpToEnd(): void {
    this.timeline?.kill();
    this.renderText(INTRO_TIMING.decodeEnd);
    gsap.set(this.block, { opacity: 1 });
    if (this.mode === 'full') gsap.set([this.canvas, '#intro-prompt', this.cursor.element], { opacity: 1 });
    this.gate();
  }

  private gate(): void {
    if (this.loaded) {
      this.exit();
      return;
    }
    this.waiting = true;
    if (this.mode === 'full') this.cursor.blink();
    gsap.to(this.progressLine, { opacity: 1, duration: 0.2 });
  }

  private assetsReady(): void {
    if (this.loaded) return;
    this.loaded = true;
    window.clearTimeout(this.safety);
    if (this.mode === 'none') {
      this.resolveHandover();
      this.resolveFinished();
    } else if (this.waiting) {
      this.waiting = false;
      gsap.to(this.progressLine, { opacity: 0, duration: 0.15, overwrite: true, onComplete: () => this.exit() });
    }
  }

  private giveUp(): void {
    console.warn('Loading is slow: opening the page with placeholders');
    this.assetsReady();
  }

  private exit(): void {
    if (this.exitTimeline) return;
    const own = this.mode === 'reduced' ? INTRO_TIMING.reduced.exit : INTRO_TIMING.exit;
    const scale = this.mode === 'full' ? INTRO_SCALE : 1;
    const duration = this.skipped ? INTRO_TIMING.skipExit / 1000 : (own * scale) / 1000;
    const handoverAt = Math.max(duration - ((INTRO_TIMING.exit - INTRO_TIMING.handover) * scale) / 1000, 0);

    this.cursor.hold();
    gsap.set(this.cursor.element, { opacity: 0 });
    const timeline = gsap
      .timeline({ onComplete: () => this.destroy() })
      .to(this.root, { opacity: 0, duration, ease: 'none' }, 0)
      .call(() => this.resolveHandover(), [], handoverAt);
    this.exitTimeline = timeline;
    if (this.mode !== 'full') return;

    timeline
      .to(this.block, { opacity: 0, y: -6, duration, ease: 'power2.in' }, 0)
      .to(this.lines[0], { letterSpacing: '0.2em', duration, ease: 'power2.in' }, 0)
      .to(this.lines[1], { letterSpacing: '0.1em', duration, ease: 'power2.in' }, 0)
      .to(this.canvas, { opacity: 0, duration, ease: 'power1.in' }, 0)
      .to(this.rain, { speedMul: 2.2, duration, ease: 'power1.in' }, 0)
      .to('[data-letterbox="top"]', { yPercent: -100, duration, ease: 'power3.inOut' }, 0)
      .to('[data-letterbox="bottom"]', { yPercent: 100, duration, ease: 'power3.inOut' }, 0);
  }

  private readonly onVisibility = (): void => {
    const hidden = document.hidden;
    if (!this.waiting) this.timeline?.paused(hidden);
    this.exitTimeline?.paused(hidden);
    this.pushIn?.paused(hidden);
    if (this.mode !== 'full') return;
    if (hidden) this.rain?.stop();
    else this.rain?.start();
  };

  private destroy(): void {
    window.clearTimeout(this.safety);
    for (const type of SKIP_EVENTS) window.removeEventListener(type, this.skip);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.timeline?.kill();
    this.rain?.destroy();
    this.pushIn?.kill();
    this.stopGrain?.();
    gsap.ticker.lagSmoothing(500, 33);
    this.root.remove();
    this.resolveHandover();
    this.resolveFinished();
  }
}
