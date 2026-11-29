import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { reducedMotion } from './motion';

interface Item {
  element: HTMLElement;
  splits: SplitText[];
  played: boolean;
}

export class TextAnimations {
  private readonly items: Item[];
  private lastWidth = window.innerWidth;
  private resizeTimer = 0;

  constructor(
    private readonly root: HTMLElement,
    private readonly onSplit: () => void = () => {},
  ) {
    this.items = [...document.querySelectorAll<HTMLElement>('[data-animation]')].map((element) => ({
      element,
      splits: [],
      played: false,
    }));
    this.items.forEach((item) => this.split(item));
    this.onSplit();
    window.addEventListener('resize', () => this.onResize());
  }

  observe(): void {
    for (const item of this.items) {
      const observer = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          observer.disconnect();
          this.play(item);
        },
        { root: this.root, rootMargin: item.element.dataset.animationThreshold ?? '0px' },
      );
      observer.observe(item.element);
    }
  }

  private split(item: Item): void {
    item.splits = [...item.element.querySelectorAll<HTMLElement>('p')].map(
      (p) => new SplitText(p, { type: 'lines', mask: 'lines', aria: 'none' }),
    );
    if (!reducedMotion) gsap.set(this.lines(item), { yPercent: 100 });
  }

  private lines(item: Item): Element[] {
    return item.splits.flatMap((split) => split.lines);
  }

  private play(item: Item): void {
    item.played = true;
    if (reducedMotion) return;
    gsap.to(this.lines(item), { yPercent: 0, stagger: 0.05, duration: 0.6, ease: 'power1.out' });
  }

  private onResize(): void {
    window.clearTimeout(this.resizeTimer);
    this.resizeTimer = window.setTimeout(() => {
      if (window.innerWidth === this.lastWidth) return;
      this.lastWidth = window.innerWidth;
      for (const item of this.items) {
        gsap.killTweensOf(this.lines(item));
        item.splits.forEach((split) => split.revert());
        item.splits = [];
        if (!item.played) this.split(item);
      }
      this.onSplit();
    }, 150);
  }
}

