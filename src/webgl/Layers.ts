import { gsap } from 'gsap';
import type { ScrollTrigger } from 'gsap/ScrollTrigger';

export class Layers {
  private far = false;

  constructor(private readonly onLensChange: (far: boolean) => void) {}

  setupScroll(): void {
    const sync = (self: ScrollTrigger): void => {
      const far = self.scroll() >= self.end;
      if (far === this.far) return;
      this.far = far;
      this.onLensChange(far);
    };

    const labels = gsap.utils.toArray<HTMLElement>('[data-layer-label]');

    gsap.set('[data-layer-image]', { opacity: 0, xPercent: -100 });
    gsap.set(labels, { opacity: 0 });

    gsap
      .timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: '#section-layers',
          start: 'top top',
          end: 'bottom bottom',
          scrub: true,
          onUpdate: sync,
          onToggle: sync,
          onRefresh: sync,
        },
      })
      .to('[data-layer-image]', { opacity: 1, xPercent: 0, stagger: 1, duration: 2 })
      .to(labels, { opacity: 1, stagger: 1, duration: 1 });
  }
}
