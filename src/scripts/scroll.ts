import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { query } from './dom';
import { reducedMotion } from './motion';

export interface Scroll {
  wrapper: HTMLElement;
  onScroll(callback: (position: number, percent: number) => void): void;
  position(): number;
  start(): void;
  lock(locked: boolean): void;
  to(element: HTMLElement, offset?: number): void;
}

export function initScroll(): Scroll {
  const wrapper = query('#scroll-container');
  const content = query('#scroll-content');

  gsap.registerPlugin(ScrollTrigger, SplitText);
  ScrollTrigger.defaults({ scroller: wrapper });

  const listeners: ((position: number, percent: number) => void)[] = [];
  const emit = (position: number, limit: number): void => {
    const percent = limit > 0 ? Math.min(Math.max((100 * position) / limit, 0), 100) : 0;
    listeners.forEach((listener) => listener(position, percent));
  };

  const lenis = reducedMotion ? null : new Lenis({ wrapper, content });
  if (lenis) {
    lenis.scrollTo(0, { immediate: true });
    lenis.stop();
    lenis.on('scroll', () => emit(lenis.scroll, lenis.dimensions.scrollHeight - lenis.dimensions.height));
    const raf = (time: number): void => {
      lenis.raf(time);
      ScrollTrigger.update();
      requestAnimationFrame(raf);
    };
    requestAnimationFrame(raf);
  } else {
    wrapper.scrollTop = 0;
    wrapper.addEventListener('scroll', () => emit(wrapper.scrollTop, wrapper.scrollHeight - wrapper.clientHeight), { passive: true });
  }

  const position = (): number => lenis?.scroll ?? wrapper.scrollTop;

  return {
    wrapper,
    position,
    onScroll: (callback) => listeners.push(callback),
    start: () => {
      lenis?.resize();
      lenis?.start();
      wrapper.focus({ preventScroll: true });
    },
    lock: (locked) => {
      if (locked) lenis?.stop();
      else lenis?.start();
      wrapper.style.overflowY = locked ? 'hidden' : '';
    },
    to: (element, offset = 0) => {
      const top = element.getBoundingClientRect().top + position() + offset;
      if (lenis) lenis.scrollTo(top, { duration: 1.2, force: true });
      else wrapper.scrollTop = top;
    },
  };
}
