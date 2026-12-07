declare module '@material-symbols/*.svg' {
  import type { SVGAttributes, VNode } from 'preact';
  const Icon: (props: Omit<SVGAttributes<SVGSVGElement>, 'children'>) => VNode;
  export default Icon;
}
