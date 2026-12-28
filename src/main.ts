import '@fontsource/alegreya/500.css';
import '@fontsource/alegreya/500-italic.css';
import '@fontsource/alegreya/600.css';
import '@fontsource/alegreya/800.css';
import '@fontsource/alegreya/900.css';
import '@fontsource/alegreya-sans/500.css';
import '@fontsource/alegreya-sans/700.css';
import '@fontsource/alegreya-sans/800.css';
import './style.css';
import { put } from './engine/i18n';
import { startStoicism } from './journeys/stoicism';

const loading = document.getElementById('loading')!, bar = loading.querySelector('progress')!;
put(loading.querySelector('p')!, 'Rowing out to the island');
startStoicism(document.getElementById('view') as HTMLCanvasElement, (t) => { bar.value = t; })
  .then(() => loading.classList.add('gone'))
  .catch((e: unknown) => {
    console.error(e);
    put(loading.querySelector('p')!, 'The island could not load. Your browser needs WebGL 2; try updating it, or open this page in another one.');
    bar.remove();
  });
