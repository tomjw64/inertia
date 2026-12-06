module.exports = function (source) {
  const viewBox = source.match(/viewBox="([^"]+)"/)?.[1];
  const body = source.match(/<svg[^>]*>([\s\S]*)<\/svg>/)?.[1];
  if (!viewBox || !body) {
    throw new Error(`Unsupported SVG: ${this.resourcePath}`);
  }
  return `
import { jsx } from 'preact/jsx-runtime';
export default (props) => jsx('svg', {
  xmlns: 'http://www.w3.org/2000/svg',
  viewBox: ${JSON.stringify(viewBox)},
  width: '1em',
  height: '1em',
  fill: 'currentColor',
  ...props,
  dangerouslySetInnerHTML: { __html: ${JSON.stringify(body)} },
});
`;
};
