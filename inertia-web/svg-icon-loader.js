const { parse } = require('svg-parser');

const toElementCode = (node) => {
  if (node.type !== 'element') {
    throw new Error(`Unsupported SVG node: ${node.type}`);
  }
  const children = node.children.map(toElementCode).join(', ');
  return `jsx(${JSON.stringify(node.tagName)}, { ...${JSON.stringify(node.properties)}, children: [${children}] })`;
};

module.exports = function (source) {
  const [svg] = parse(source).children;
  if (svg?.tagName !== 'svg') {
    throw new Error(`Unsupported SVG: ${this.resourcePath}`);
  }
  const { viewBox } = svg.properties;
  const children = svg.children.map(toElementCode).join(', ');
  return `
import { jsx } from 'preact/jsx-runtime';
const children = [${children}];
export default (props) => jsx('svg', {
  xmlns: 'http://www.w3.org/2000/svg',
  viewBox: ${JSON.stringify(viewBox)},
  width: '1em',
  height: '1em',
  fill: 'currentColor',
  ...props,
  children,
});
`;
};
