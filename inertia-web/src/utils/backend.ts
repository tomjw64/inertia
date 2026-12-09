import { CheckSolutionResult, encode_solution, Solution } from 'inertia-core';

const BACKEND_PREFIX = '/backend';
const WS_PROTOCOL = window.location.protocol === 'https:' ? 'wss:' : 'ws:';

export const WS_URL = `${WS_PROTOCOL}//${window.location.host}${BACKEND_PREFIX}/ws`;

export const getBackendUrl = (relative: string) => {
  const path = relative.startsWith('/') ? relative : `/${relative}`;
  return `${BACKEND_PREFIX}${path}`;
};

export const checkSolutionWithBackend = async (
  relative: string,
  solution: Solution,
): Promise<CheckSolutionResult> => {
  const response = await fetch(getBackendUrl(relative), {
    method: 'PUT',
    body: encode_solution(solution),
  });
  const data = await response.json();
  return data.result as CheckSolutionResult;
};
