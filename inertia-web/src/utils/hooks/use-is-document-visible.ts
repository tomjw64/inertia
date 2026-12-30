import { signal } from '@preact/signals';

export const getIsDocumentVisible = () =>
  document.visibilityState === 'visible';

export const isDocumentVisibleSignal = signal(getIsDocumentVisible());

document.addEventListener('visibilitychange', () => {
  isDocumentVisibleSignal.value = getIsDocumentVisible();
});

export const useIsDocumentVisible = () => isDocumentVisibleSignal.value;
