const PER_CHAR = 24;
const JITTER = 8;
const SPACE_PAUSE = 30;
const FLASH = 17;

export interface TextEffect {
  render(ms: number): void;
  readonly head: HTMLElement | null;
}

export function splitChars(line: HTMLElement): HTMLElement[] {
  const spans = [...(line.textContent ?? '')].map((char) => {
    const span = document.createElement('span');
    span.textContent = char;
    span.style.visibility = 'hidden';
    return span;
  });
  line.replaceChildren(...spans);
  return spans;
}

export function typewriter(line: HTMLElement, duration: number): TextEffect {
  const spans = splitChars(line);
  let time = 0;
  const times = spans.map((span) => {
    const at = time;
    time += PER_CHAR + (Math.random() * 2 - 1) * JITTER + (span.textContent === ' ' ? SPACE_PAUSE : 0);
    return at;
  });
  const scale = duration / time;
  let head: HTMLElement | null = null;
  return {
    get head() {
      return head;
    },
    render(ms) {
      head = null;
      spans.forEach((span, i) => {
        const age = ms - times[i]! * scale;
        span.style.visibility = age >= 0 ? 'visible' : 'hidden';
        span.classList.toggle('is-fresh', age >= 0 && age < FLASH);
        if (age >= 0) head = span;
      });
    },
  };
}
