import {
  decode_position,
  decode_solution,
  encode_position,
  encode_solution,
} from 'inertia-core';
import { isNotNil } from 'es-toolkit';
import { useEffect, useState } from 'preact/hooks';
import { NamedPosition, NamedSolution } from '../types';
import { Nullable } from './types';

const URL_WRITE_DELAY_MS = 200;

type UrlListParam<T> = {
  param: string;
  parse: (value: string) => Nullable<T>;
  format: (item: T) => string;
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

const namedCodec = <T>(
  encode: (value: T) => string,
  decode: (encoded: string) => Nullable<T>,
) => ({
  format: (value: T, name?: string) =>
    name ? `${encode(value)}:${name}` : encode(value),
  parse: (param: string) => {
    const { encoded, name } = splitNamedParam(param);
    const value = encoded ? decode(encoded) : undefined;
    return value == null ? undefined : { name, value };
  },
});

const positionCodec = namedCodec(encode_position, decode_position);
const solutionCodec = namedCodec(encode_solution, decode_solution);

const POSITION_PARAM: UrlListParam<NamedPosition> = {
  param: 'position',
  parse: (value) => {
    const parsed = positionCodec.parse(value);
    return parsed && { name: parsed.name, position: parsed.value };
  },
  format: ({ name, position }) => positionCodec.format(position, name),
};

const SOLUTION_PARAM: UrlListParam<NamedSolution> = {
  param: 'solution',
  parse: (value) => {
    const parsed = solutionCodec.parse(value);
    return parsed && { name: parsed.name, solution: parsed.value };
  },
  format: ({ name, solution }) => solutionCodec.format(solution, name),
};

export const getBoardExplorerUrl = (
  position: NamedPosition,
  solutions: NamedSolution[] = [],
) => {
  const params = new URLSearchParams([
    [POSITION_PARAM.param, POSITION_PARAM.format(position)],
    ...solutions.map((solution) => [
      SOLUTION_PARAM.param,
      SOLUTION_PARAM.format(solution),
    ]),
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

const useUrlSyncedList = <T>({ param, parse, format }: UrlListParam<T>) => {
  const [items, setItems] = useState(() =>
    new URLSearchParams(window.location.search)
      .getAll(param)
      .map(parse)
      .filter(isNotNil),
  );
  useEffect(() => {
    const timeout = setTimeout(
      () => setUrlParam(param, items.map(format)),
      URL_WRITE_DELAY_MS,
    );
    return () => clearTimeout(timeout);
  }, [param, format, items]);
  return [items, setItems] as const;
};

export const useUrlSyncedPositionsState = () =>
  useUrlSyncedList(POSITION_PARAM);

export const useUrlSyncedSolutionsState = () =>
  useUrlSyncedList(SOLUTION_PARAM);
