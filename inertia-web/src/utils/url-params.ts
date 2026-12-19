import {
  decode_position,
  decode_solution,
  encode_position,
  encode_solution,
} from 'inertia-core';
import { debounce } from 'es-toolkit';
import { useEffect, useState } from 'preact/hooks';
import { NamedPosition, NamedSolution } from '../types';

const encodeNamedPosition = (position: NamedPosition) =>
  `${encode_position(position.position)}${position.name ? ':' + position.name : ''}`;

const encodeNamedSolution = (solution: NamedSolution) =>
  `${encode_solution(solution.solution)}${solution.name ? ':' + solution.name : ''}`;

export const getBoardExplorerUrl = (
  position: NamedPosition,
  solutions: NamedSolution[] = [],
) => {
  const params = new URLSearchParams([
    ['position', encodeNamedPosition(position)],
    ...solutions.map((solution) => ['solution', encodeNamedSolution(solution)]),
  ]);
  return `/explore?${params.toString()}`;
};

export const clearUrlParams = (params: string[]) => {
  for (const param of params) {
    setUrlParam(param, ['']);
  }
};

export const setUrlParam = (param: string, values: string[]) => {
  const currentState = window.history.state;
  const currentSearchParams = new URLSearchParams(window.location.search);
  currentSearchParams.delete(param);
  for (const value of values) {
    if (!value) {
      continue;
    }
    currentSearchParams.append(param, value);
  }
  const newUrl = [window.location.pathname, currentSearchParams.toString()]
    .filter(Boolean)
    .join('?');
  window.history.replaceState(currentState, '', newUrl);
};

export const debouncedSetUrlParam = debounce(setUrlParam, 200);

const splitNamedParam = (param: string) => {
  const separatorIndex = param.indexOf(':');
  if (separatorIndex === -1) {
    return { encoded: param };
  }
  return {
    encoded: param.slice(0, separatorIndex),
    name: param.slice(separatorIndex + 1),
  };
};

const parseNamedPosition = (param: string): NamedPosition[] => {
  const { encoded, name } = splitNamedParam(param);
  const position = encoded ? decode_position(encoded) : undefined;
  return position ? [{ name, position }] : [];
};

const parseNamedSolution = (param: string): NamedSolution[] => {
  const { encoded, name } = splitNamedParam(param);
  const solution = encoded ? decode_solution(encoded) : undefined;
  return solution ? [{ name, solution }] : [];
};

const useUrlSyncedState = <T>(
  param: string,
  parse: (value: string) => T[],
  encode: (item: T) => string,
) => {
  const [items, setItems] = useState(() =>
    new URLSearchParams(window.location.search).getAll(param).flatMap(parse),
  );
  useEffect(() => {
    debouncedSetUrlParam(param, items.map(encode));
  }, [param, items, encode]);
  return [items, setItems] as const;
};

export const useUrlSyncedPositionsState = () =>
  useUrlSyncedState('position', parseNamedPosition, encodeNamedPosition);

export const useUrlSyncedSolutionsState = () =>
  useUrlSyncedState('solution', parseNamedSolution, encodeNamedSolution);
