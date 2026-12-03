const BACKEND_PREFIX = '/backend';
const WS_PROTOCOL = window.location.protocol === 'https:' ? 'wss:' : 'ws:';

export const WS_URL = `${WS_PROTOCOL}//${window.location.host}${BACKEND_PREFIX}/ws`;

export const getBackendUrl = (relative: string) => {
  const path = relative.startsWith('/') ? relative : `/${relative}`;
  return `${BACKEND_PREFIX}${path}`;
};
