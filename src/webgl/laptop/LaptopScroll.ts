import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { query } from '../utils/dom';
import { HERO, type Laptop } from './Laptop';
import { LID_OPEN, partNames } from './parts';
import type { PartViewer } from './PartViewer';

const TURN = Math.PI * 2;
const ISO = { rx: 0.52, ry: TURN - Math.PI / 4, x: 0.6, y: 0.4, z: -2.5 };
const DIVE = { rx: (20 * Math.PI) / 180, ry: TURN, x: 0, y: 0, z: 0 };

export class LaptopScroll {
  private first: ScrollTrigger | undefined;
  private second: ScrollTrigger | undefined;

  constructor(
    private readonly laptop: Laptop,
    private readonly viewer: PartViewer,
  ) {}

  setup(): void {
    const { state, sectionDone } = this.laptop;
    const trigger = '#section-hero-laptop';
    const sync = (): void => {
      if (!this.first || !this.second) return;
      const scroll = this.first.scroll();
      this.viewer.setHoverable(scroll >= this.first.end && scroll < this.second.start);
    };
    const base = { trigger, scrub: true, invalidateOnRefresh: true, onUpdate: sync, onToggle: sync, onRefresh: sync };
    const defaults = { ease: 'none', immediateRender: false };

    const first = gsap.timeline({
      defaults,
      scrollTrigger: { ...base, start: 'top top', end: () => `${window.innerHeight * 3} center` },
    });
    first
      .fromTo(state.pose, { ...HERO }, { ...ISO, duration: 0.5 }, 0)
      .fromTo(state, { lid: LID_OPEN }, { lid: 0, duration: 0.12 }, 0.5)
      .fromTo(state, { screenMix: 1 }, { screenMix: 0.15, duration: 0.38 }, 0.62)
      .fromTo(state, { hero: 1 }, { hero: 0, duration: 0.5 }, 0)
      .fromTo(state, { blueprint: 0 }, { blueprint: 1, duration: 0.3 }, 0.16);
    partNames.forEach((name, i) => {
      first.fromTo(
        state.explode,
        { [name]: 0 },
        { [name]: 1, duration: 0.22, ease: 'expo.inOut' },
        0.62 + (i / (partNames.length - 1)) * 0.16,
      );
    });

    const second = gsap.timeline({
      defaults,
      scrollTrigger: { ...base, start: () => `${window.innerHeight * 4} center`, end: 'bottom top' },
    });
    for (const name of partNames) second.fromTo(state.explode, { [name]: 1 }, { [name]: 0, duration: 0.2 }, 0);
    second
      .fromTo(state, { blueprint: 1 }, { blueprint: 0, duration: 0.22 }, 0.18)
      .fromTo(state, { lid: 0 }, { lid: LID_OPEN, duration: 0.2 }, 0.2)
      .fromTo(state, { screenMix: 0.15 }, { screenMix: 1, duration: 0.2 }, 0.2)
      .fromTo(state.pose, { ...ISO }, { ...DIVE, duration: 0.3 }, 0.15)
      .fromTo(state, { dive: 0 }, { dive: 1, duration: 0.28, ease: 'power1.in' }, 0.4)
      .set({}, {}, 1);

    this.first = first.scrollTrigger;
    this.second = second.scrollTrigger;

    const mask = query('#laptop-section-mask');
    gsap.fromTo(
      sectionDone,
      { value: 0 },
      {
        value: 1,
        ease: 'none',
        immediateRender: false,
        onUpdate: () => {
          mask.style.opacity = sectionDone.value < 1 ? String(sectionDone.value) : '0';
        },
        scrollTrigger: { trigger, scrub: true, start: 'bottom bottom', end: '99% top' },
      },
    );
  }

}
