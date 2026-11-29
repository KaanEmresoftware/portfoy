import { query } from '../../scripts/dom';

export { query };

export function watchVisibility(selector: string): { visible: boolean } {
  const state = { visible: false };
  new IntersectionObserver(
    (entries) => {
      const last = entries[entries.length - 1];
      if (last) state.visible = last.isIntersecting;
    },
    { root: query('#scroll-container') },
  ).observe(query(selector));
  return state;
}
