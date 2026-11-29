const SIZE = 256;

export function startGrain(element: HTMLElement): () => void {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  const noise = ctx.createImageData(SIZE, SIZE);
  for (let i = 0; i < noise.data.length; i += 4) {
    noise.data[i] = noise.data[i + 1] = noise.data[i + 2] = Math.random() * 256;
    noise.data[i + 3] = 255;
  }
  ctx.putImageData(noise, 0, 0);

  let url = '';
  let frame = 0;
  let count = 0;
  let stopped = false;
  canvas.toBlob((blob) => {
    if (!blob || stopped) return;
    url = URL.createObjectURL(blob);
    element.style.backgroundImage = `url(${url})`;
  });
  const move = (): void => {
    if (count++ % 2 === 0) element.style.backgroundPosition = `${Math.floor(Math.random() * SIZE)}px ${Math.floor(Math.random() * SIZE)}px`;
    frame = requestAnimationFrame(move);
  };
  frame = requestAnimationFrame(move);

  return () => {
    stopped = true;
    cancelAnimationFrame(frame);
    if (url) URL.revokeObjectURL(url);
  };
}
