import { gsap } from 'gsap';

const BLINK = 0.53;

export class Cursor {
  private blinking: gsap.core.Tween | null = null;

  constructor(readonly element: HTMLElement) {}

  moveTo(line: HTMLElement, head: HTMLElement | null): void {
    if (this.element.parentElement !== line) line.append(this.element);
    this.element.style.left = `${head ? head.offsetLeft + head.offsetWidth : 0}px`;
  }

  blink(): void {
    this.blinking ??= gsap.to(this.element, { opacity: 0, duration: 0.001, repeat: -1, yoyo: true, repeatDelay: BLINK });
  }

  hold(): void {
    this.blinking?.kill();
    this.blinking = null;
    gsap.set(this.element, { opacity: 1 });
  }
}
