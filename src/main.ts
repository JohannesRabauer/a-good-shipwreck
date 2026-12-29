import '@fontsource/alegreya/500.css';
import '@fontsource/alegreya/500-italic.css';
import '@fontsource/alegreya/600.css';
import '@fontsource/alegreya/800.css';
import '@fontsource/alegreya/900.css';
import '@fontsource/alegreya-sans/500.css';
import '@fontsource/alegreya-sans/700.css';
import '@fontsource/alegreya-sans/800.css';
import './style.css';
import { chapter } from './chapters';
import { put, register } from './engine/i18n';
import { DE } from './text.de';

register('de', DE);
document.documentElement.dataset.chapter = chapter.id;
const loading = document.getElementById('loading')!, bar = loading.querySelector('progress')!;
put(loading.querySelector('p')!, chapter.wait);
const start = chapter.id === 'nvc' ? import('./journeys/nvc').then((m) => m.start) : import('./journeys/stoicism').then((m) => m.start);
start.then((go) => go(document.getElementById('view') as HTMLCanvasElement, (t) => { bar.value = t; }))
  .then(() => loading.classList.add('gone'))
  .catch((e: unknown) => {
    console.error(e);
    put(loading.querySelector('p')!, 'The game could not load. Your browser needs WebGL 2; try updating it, or open this page in another one.');
    bar.remove();
  });
