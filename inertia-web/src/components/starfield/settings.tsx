import { ComponentChildren, createContext } from 'preact';
import { useContext } from 'preact/hooks';
import { Signal, useSignal } from '@preact/signals';

export type StarfieldSettings = {
  numStars: number;
  speed: number;
  isPaused: boolean;
};

const DEFAULT_STARFIELD_SETTINGS: StarfieldSettings = {
  numStars: 500,
  speed: 0.5,
  isPaused: false,
};

const StarfieldSettingsContext =
  createContext<Signal<StarfieldSettings> | null>(null);

export const StarfieldSettingsProvider = ({
  children,
}: {
  children: ComponentChildren;
}) => {
  const settings = useSignal(DEFAULT_STARFIELD_SETTINGS);
  return (
    <StarfieldSettingsContext.Provider value={settings}>
      {children}
    </StarfieldSettingsContext.Provider>
  );
};

export const useStarfieldSettings = () => {
  const settings = useContext(StarfieldSettingsContext);
  if (!settings) {
    throw new Error(
      'useStarfieldSettings must be used within StarfieldSettingsProvider',
    );
  }
  return settings;
};
