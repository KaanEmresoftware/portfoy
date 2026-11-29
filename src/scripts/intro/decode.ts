import { splitChars, type TextEffect } from './typewriter';

const STEP = 22;
const FRAME = 1000 / 60;
const FRAMES = [3, 7] as const;

export function decode(line: HTMLElement, duration: number): TextEffect {
  const spans = splitChars(line);
  const letters = spans.map((span, i) => {
    const start = i * STEP;
    const frames = FRAMES[0] + Math.floor(Math.random() * (FRAMES[1] - FRAMES[0] + 1));
    return { span, char: span.textContent ?? '', start, lock: Math.min(start + frames * FRAME, duration) };
  });
  let head: HTMLElement | null = null;
  return {
    get head() {
      return head;
    },
    render(ms) {
      head = null;
      for (const { span, char, start, lock } of letters) {
        const shown = ms >= start;
        const running = shown && ms < lock && char !== ' ';
        span.style.visibility = shown ? 'visible' : 'hidden';
        span.textContent = running ? (Math.random() < 0.5 ? '0' : '1') : char;
        span.classList.toggle('is-running', running);
        if (shown) head = span;
      }
    },
  };
}
