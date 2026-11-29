export function initDesignGrid(): void {
  const grid = document.querySelector<HTMLElement>('#design-grid');
  if (!grid) return;
  window.addEventListener('keydown', (event) => {
    if (event.code !== 'KeyG' || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.target instanceof HTMLInputElement || document.querySelector('dialog[open]')) return;
    grid.classList.toggle('visible');
  });
}
