import {
  decode_position,
  decode_solution,
  encode_position,
  encode_solution,
} from 'inertia-core';
import { debounce } from 'es-toolkit';
import { useEffect, useMemo, useState } from 'preact/hooks';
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

export const useUrlSyncedPositionsState = () => {
  const initialUrlPositions = useInitialUrlPositions();
  const [positions, setPositions] = useState<NamedPosition[]>(
    initialUrlPositions.length ? initialUrlPositions : [],
  );
  useEffect(() => {
    debouncedSetUrlParam('position', positions.map(encodeNamedPosition));
  }, [positions]);
  return [positions, setPositions] as [typeof positions, typeof setPositions];
};

export const useUrlSyncedSolutionsState = () => {
  const initialUrlSolutions = useInitialUrlSolutions();
  const [solutions, setSolutions] =
    useState<NamedSolution[]>(initialUrlSolutions);
  useEffect(() => {
    debouncedSetUrlParam('solution', solutions.map(encodeNamedSolution));
  }, [solutions]);
  return [solutions, setSolutions] as [typeof solutions, typeof setSolutions];
};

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

export const useInitialUrlPositions = () => {
  return useMemo(
    () =>
      new URLSearchParams(window.location.search)
        .getAll('position')
        .flatMap((param) => {
          const { encoded, name } = splitNamedParam(param);
          if (!encoded) {
            return [];
          }
          const position = decode_position(encoded);
          if (!position) {
            return [];
          }
          return [{ name, position }];
        }),
    [],
  );
};

export const useInitialUrlSolutions = () => {
  return useMemo(
    () =>
      new URLSearchParams(window.location.search)
        .getAll('solution')
        .flatMap((param) => {
          const { encoded, name } = splitNamedParam(param);
          if (!encoded) {
            return [];
          }
          const solution = decode_solution(encoded);
          if (!solution) {
            return [];
          }
          return [{ name, solution }];
        }),
    [],
  );
};
