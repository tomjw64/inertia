import { useState } from 'preact/hooks';
import { range } from 'es-toolkit';
import RefreshIcon from '@material-symbols/svg-600/outlined/refresh.svg';
import style from './style.module.scss';
import { FieldLabel } from '../field-label';
import { MenuList } from '../menu-list';
import { ThemedFormLine, ThemedInput } from '../themed-form';
import { generatePlayerName } from '../../utils/player-gen';

const generateSuggestions = (count: number) =>
  range(count).map(generatePlayerName);

export const NameEditor = ({
  numSuggestions,
  name,
  onChange,
}: {
  numSuggestions: number;
  name: string;
  onChange: (name: string) => void;
}) => {
  const [suggestions, setSuggestions] = useState(() =>
    generateSuggestions(numSuggestions),
  );

  const swapWithSuggestion = (index: number, suggestion: string) => {
    onChange(suggestion);
    setSuggestions(suggestions.with(index, name || generatePlayerName()));
  };

  return (
    <div>
      <FieldLabel text="Name shown to other players" />
      <ThemedFormLine fill>
        <ThemedInput
          label="Player name"
          value={name}
          onInput={(event) => onChange(event.currentTarget.value)}
        />
      </ThemedFormLine>
      <div className={style.suggestions}>
        <FieldLabel text="Or take one of these">
          <button
            className={style.more}
            onClick={() => setSuggestions(generateSuggestions(numSuggestions))}
          >
            <RefreshIcon />
            More
          </button>
        </FieldLabel>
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
    </div>
  );
};
