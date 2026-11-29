export function assertLayersAligned(): void {
  const back = document.querySelector<HTMLElement>('#back-layer');
  const front = document.querySelector<HTMLElement>('#content');
  if (!back || !front) throw new Error('Layer containers are missing');

  for (const name of ['laptop', 'projects', 'layers', 'scan']) {
    const a = back.querySelector<HTMLElement>(`[data-section="${name}"]`);
    const b = front.querySelector<HTMLElement>(`[data-section="${name}"]`);
    if (!a || !b) {
      console.error(`Layer assert: section "${name}" is missing in one layer`);
      continue;
    }
    if (a.offsetTop !== b.offsetTop || a.offsetHeight !== b.offsetHeight) {
      console.error(`Layer assert: "${name}" differs (back ${a.offsetTop}/${a.offsetHeight}, front ${b.offsetTop}/${b.offsetHeight})`);
    }
  }
}
