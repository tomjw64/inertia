import { useEffect, useState } from 'preact/hooks';

export const getIsDocumentVisible = () =>
  document.visibilityState === 'visible';

export const useIsDocumentVisible = () => {
  const [isDocumentVisible, setIsDocumentVisible] =
    useState(getIsDocumentVisible);

  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsDocumentVisible(getIsDocumentVisible());
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  return isDocumentVisible;
};
