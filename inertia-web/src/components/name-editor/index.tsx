import { Fragment } from 'preact';
import { useState } from 'preact/hooks';
import RefreshIcon from '@material-symbols/svg-600/outlined/refresh.svg';
import style from './style.module.scss';
import { Divider } from '../divider';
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
        <ThemedFormLabel above>Callsign</ThemedFormLabel>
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
            Suggestions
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
            <Fragment key={index}>
              {index > 0 && <Divider compact />}
              <button
                className={style.suggestion}
                onClick={() => swapWithSuggestion(index, suggestion)}
              >
                {suggestion}
              </button>
            </Fragment>
          ))}
        </MenuList>
      </div>
    </>
  );
};
