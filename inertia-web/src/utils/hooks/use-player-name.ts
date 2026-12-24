import { useState } from 'preact/hooks';
import { generatePlayerName } from '../player-gen';
import { getPlayerName, savePlayerName } from '../storage';

export const usePlayerName = () => {
  const [name, setName] = useState(getPlayerName);

  const updateName = (updatedName: string) => {
    setName(updatedName);
    savePlayerName(updatedName);
  };

  const replaceBlankName = () => {
    if (!name.trim()) {
      updateName(generatePlayerName());
    }
  };

  return { name, updateName, replaceBlankName };
};
