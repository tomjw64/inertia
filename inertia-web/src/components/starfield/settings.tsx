import { ComponentChildren, createContext } from 'preact';
import { useContext, useState } from 'preact/hooks';
import { ReadonlySignal, Signal, signal } from '@preact/signals';
import {
  StarfieldSettings,
  loadStarfieldSettings,
  saveStarfieldSettings,
} from '../../utils/starfield-settings';

type StarfieldSettingsContextValue = {
  settings: ReadonlySignal<StarfieldSettings>;
  updateSettings: (update: Partial<StarfieldSettings>) => void;
};

const StarfieldSettingsContext =
  createContext<StarfieldSettingsContextValue | null>(null);

const createContextValue = (
  settings: Signal<StarfieldSettings>,
): StarfieldSettingsContextValue => ({
  settings,
  updateSettings: (update) => {
    settings.value = { ...settings.value, ...update };
    saveStarfieldSettings(settings.value);
  },
});

export const StarfieldSettingsProvider = ({
  children,
}: {
  children: ComponentChildren;
}) => {
  const [contextValue] = useState(() =>
    createContextValue(signal(loadStarfieldSettings())),
  );
  return (
    <StarfieldSettingsContext.Provider value={contextValue}>
      {children}
    </StarfieldSettingsContext.Provider>
  );
};

export const useStarfieldSettings = () => {
  const contextValue = useContext(StarfieldSettingsContext);
  if (!contextValue) {
    throw new Error(
      'useStarfieldSettings must be used within StarfieldSettingsProvider',
    );
  }
  return contextValue;
};
