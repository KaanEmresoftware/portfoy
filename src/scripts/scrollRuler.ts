import { query } from './dom';

export function initScrollRuler(): (percent: number) => void {
  const cursor = query('#scroller-cursor');
  return (percent) => {
    cursor.style.left = `${percent}%`;
  };
}
