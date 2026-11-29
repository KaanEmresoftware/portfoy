import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { contact } from '../content/copy';
import { Canvas } from '../webgl/Canvas';
import { PhysicsFooter } from '../webgl/footer/PhysicsFooter';
import { createProjectAtlas } from '../webgl/ProjectAtlas';
import { ProjectHelix } from '../webgl/ProjectHelix';
import { Scan } from '../webgl/Scan';
import { readColors } from '../webgl/utils/colors';
import { Laptop, loadLaptopModel } from '../webgl/laptop/Laptop';
import { LaptopScroll } from '../webgl/laptop/LaptopScroll';
import { PartViewer } from '../webgl/laptop/PartViewer';
import { createFinishes } from '../webgl/laptop/finishes';
import { Layers } from '../webgl/Layers';
import { ScreenContent } from '../webgl/laptop/ScreenContent';
import { assertLayersAligned } from './assertLayers';
import { type Actions, printLines, runCommand } from './commands';
import { initDesignGrid } from './designGrid';
import type { Intro, LoadStep } from './intro/Intro';
import { query } from './dom';
import { reducedMotion } from './motion';
import { initScroll } from './scroll';
import { initScrollRuler } from './scrollRuler';
import { Terminal } from './terminal';
import { TextAnimations } from './textAnimations';

export async function start(intro: Intro): Promise<void> {
  initDesignGrid();
  readColors();
  const scroll = initScroll();
  const moveRuler = initScrollRuler();

  const terminal = new Terminal(scroll, (index) => goToProject(index));

  const output = query('#footer-output');
  const footerActions: Actions = {
    openProject: (index) => goToProject(index),
    clear: () => output.replaceChildren(),
    exit: () => output.replaceChildren(),
  };
  const runInFooter = (command: string): void => {
    output.replaceChildren();
    const lines = runCommand(command, footerActions);
    if (command !== 'clear') printLines(output, [{ text: `${contact.prompt} ${command}`, tone: 'dim' }, ...lines]);
  };
  if (!reducedMotion) gsap.to('[data-caret]', { opacity: 0, duration: 0.5, ease: 'steps(1)', repeat: -1, yoyo: true, repeatDelay: 0.1 });

  let canvas: Canvas | undefined;
  let ready = false;
  let rendering = false;
  scroll.onScroll((position, percent) => {
    canvas?.onScroll(position);
    moveRuler(percent);
  });
  const render = (): void => {
    if (rendering) canvas?.render();
    requestAnimationFrame(render);
  };
  requestAnimationFrame(render);

  const assert = (): void => {
    if (import.meta.env.DEV) assertLayersAligned();
  };
  let text: TextAnimations | undefined;
  let laptop: Laptop | undefined;
  let finishes: ReturnType<typeof createFinishes> | undefined;
  let laptopScroll: LaptopScroll | undefined;
  let helix: ProjectHelix | undefined;
  let scan: Scan | undefined;
  const layers = new Layers((far) => canvas?.setLens(far ? 10 : 45, far ? 40 : 10));

  const goToProject = (index: number): void => {
    const row = document.querySelector<HTMLElement>(`[data-project-row="${index}"]`);
    if (!row) return;
    scroll.to(row, -window.innerHeight * 0.45);
    row.dataset.active = 'true';
    window.setTimeout(() => delete row.dataset.active, 2500);
  };

  const steps: LoadStep[] = [
    {
      kb: 120,
      run: async () => {
        const faces = ['400 1em "JetBrains Mono"', '500 1em "JetBrains Mono"', '700 1em "JetBrains Mono"', '800 1em "JetBrains Mono"', '600 1em Inter'];
        await Promise.all(faces.map((face) => document.fonts.load(face, 'AĞİŞğış')));
        await document.fonts.ready;
        text = new TextAnimations(scroll.wrapper, () => {
          if (ready) ScrollTrigger.refresh();
          assert();
        });
      },
    },
    {
      kb: 40,
      run: async () => {
        canvas = new Canvas();
        if (import.meta.env.DEV) Object.assign(window, { __canvas: canvas });
        await canvas.enableDebug();
      },
    },
    {
      kb: 60,
      run: () => {
        if (!canvas) throw new Error('no WebGL context');
        finishes = createFinishes(canvas.stage.renderer);
      },
    },
    {
      kb: 220,
      run: async () => {
        if (!canvas || !finishes) throw new Error('no WebGL context');
        const model = await loadLaptopModel();
        const instance = new Laptop(canvas.stage, model, finishes);
        canvas.add(new ScreenContent(canvas.stage, instance));
        const viewer = new PartViewer(canvas.stage, instance);
        laptopScroll = new LaptopScroll(instance, viewer);
        canvas.add(viewer);
        laptop = canvas.add(instance);
        laptop.prepareIn();
        if (import.meta.env.DEV) Object.assign(window, { __laptop: laptop });
      },
    },
    {
      kb: 150,
      run: async () => {
        if (!canvas) throw new Error('no WebGL context');
        helix = canvas.add(new ProjectHelix(canvas.stage, await createProjectAtlas()));
      },
    },
    {
      kb: 60,
      run: () => {
        if (!canvas) throw new Error('no WebGL context');
        scan = canvas.add(new Scan(canvas.stage));
      },
    },
    {
      kb: 90,
      run: () => {
        if (!canvas) throw new Error('no WebGL context');
        const footer = canvas.add(new PhysicsFooter(canvas.stage, runInFooter));
        if (import.meta.env.DEV) Object.assign(window, { __footer: footer });
      },
    },
    {
      kb: 140,
      run: async () => {
        if (!canvas) throw new Error('no WebGL context');
        await laptop?.warmUp();
        await canvas.warmUp();
      },
    },
  ];

  const loading = intro.load(steps);
  await intro.handover;
  rendering = true;
  gsap.to('[data-scroller-pin]', { opacity: 1, stagger: 0.012, duration: 0.045 });
  gsap.to('#scroller-cursor', { opacity: 1, duration: 0.3, delay: 0.4 });
  const entrance = laptop?.animateIn();
  text?.observe();
  const lateText = !text;
  await Promise.all([intro.finished, entrance?.then()]);

  query('[data-scrollable-content]').classList.remove('blocked');
  query('#content').inert = false;
  scroll.start();
  terminal.enabled = true;

  await loading;
  if (!entrance) laptop?.animateIn();
  if (lateText) text?.observe();
  laptopScroll?.setup();
  helix?.setupScroll();
  layers.setupScroll();
  scan?.setupScroll();
  ScrollTrigger.refresh();
  canvas?.onScroll(scroll.position());
  ready = true;
  window.addEventListener('resize', () => requestAnimationFrame(assert));
}
