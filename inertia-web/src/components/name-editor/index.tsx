import { useState } from 'preact/hooks';
import RefreshIcon from '@material-symbols/svg-600/outlined/refresh.svg';
import style from './style.module.scss';
import { MenuList } from '../menu-list';
import { ThemedFormLabel, ThemedFormLine, ThemedInput } from '../themed-form';
import {
  generatePlayerName,
  generatePlayerNames,
} from '../../utils/player-gen';

const SUGGESTION_COUNT = 3;

const generateSuggestions = () => generatePlayerNames(SUGGESTION_COUNT);

export const NameEditor = ({
  name,
  onChange,
}: {
  name: string;
  onChange: (name: string) => void;
}) => {
  const [suggestions, setSuggestions] = useState(generateSuggestions);

  const replaceBlankName = () => {
    if (!name.trim()) {
      onChange(generatePlayerName());
    }
  };

  const swapWithSuggestion = (index: number, suggestion: string) => {
    onChange(suggestion);
    setSuggestions(suggestions.with(index, name));
  };

  return (
    <>
      <label onFocusOut={replaceBlankName}>
        <ThemedFormLabel above>Name shown to other players</ThemedFormLabel>
        <ThemedFormLine fill>
          <ThemedInput
            value={name}
            onInput={(event) => onChange(event.currentTarget.value)}
          />
        </ThemedFormLine>
      </label>
      <div>
        <ThemedFormLabel above>
          <div className={style.suggestionsHeader}>
            Or take one of these
            <button
              className={style.more}
              onClick={() => setSuggestions(generateSuggestions())}
            >
              <RefreshIcon />
              More
            </button>
          </div>
        </ThemedFormLabel>
        <MenuList>
          {suggestions.map((suggestion, index) => (
            <button
              key={index}
              className={style.suggestion}
              onClick={() => swapWithSuggestion(index, suggestion)}
            >
              {suggestion}
            </button>
          ))}
        </MenuList>
      </div>
    </>
  );
};
