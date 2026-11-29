import { Intro } from './intro/Intro';
import { query } from './dom';

const intro = new Intro();
void intro.play();
import('./app')
  .then(({ start }) => start(intro))
  .catch((error: unknown) => {
    console.warn('The application did not load', error);
    query('[data-scrollable-content]').classList.remove('blocked');
    query('#content').inert = false;
  });
