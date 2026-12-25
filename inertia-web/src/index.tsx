import '@fontsource/chakra-petch/latin-300.css';
import '@fontsource/chakra-petch/latin-400.css';
import '@fontsource/chakra-petch/latin-500.css';
import '@fontsource/chakra-petch/latin-600.css';
import '@fontsource/chakra-petch/latin-700.css';
import '@fontsource/chivo-mono/latin-400.css';
import App from './app';
import { render } from 'preact';

const loadFonts = () =>
  Promise.allSettled(Array.from(document.fonts, (font) => font.load()));

const anchor = document.body.querySelector('#app');
if (anchor) {
  // Text would otherwise flash the first time that each weight is used.
  loadFonts().then(() => render(<App />, anchor));
} else {
  document.body.textContent = 'Could not render.';
}
