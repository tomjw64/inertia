import { parse } from 'svg-parser';

const toElementData = ({ type, tagName, properties, children }) => {
  if (type !== 'element') {
    throw new Error(`Unsupported SVG node: ${type}`);
  }
  return { tagName, properties, children: children.map(toElementData) };
};

export default function (source) {
  const [svg] = parse(source).children;
  if (svg?.tagName !== 'svg') {
    throw new Error(`Unsupported SVG: ${this.resourcePath}`);
  }
  return `
import { jsx } from 'preact/jsx-runtime';
const toVNode = ({ tagName, properties, children }) =>
  jsx(tagName, { ...properties, children: children.map(toVNode) });
const children = ${JSON.stringify(svg.children.map(toElementData))}.map(toVNode);
export default function Icon(props) {
  return jsx('svg', {
    xmlns: 'http://www.w3.org/2000/svg',
    viewBox: ${JSON.stringify(svg.properties.viewBox)},
    width: '1em',
    height: '1em',
    fill: 'currentColor',
    ...props,
    children,
  });
}
`;
}
