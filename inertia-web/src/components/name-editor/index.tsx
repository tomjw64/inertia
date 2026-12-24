import { useState } from 'preact/hooks';
import { range } from 'es-toolkit';
import RefreshIcon from '@material-symbols/svg-600/outlined/refresh.svg';
import style from './style.module.scss';
import { FieldLabel } from '../field-label';
import { ThemedFormLine, ThemedInput } from '../themed-form';
import { generatePlayerName } from '../../utils/player-gen';

const NUM_SUGGESTIONS = 3;

const generateSuggestions = () =>
  range(NUM_SUGGESTIONS).map(generatePlayerName);

export const NameEditor = ({
  name,
  onChange,
}: {
  name: string;
  onChange: (name: string) => void;
}) => {
  const [suggestions, setSuggestions] = useState(generateSuggestions);

  const swapWithSuggestion = (index: number, suggestion: string) => {
    onChange(suggestion);
    setSuggestions(suggestions.with(index, name || generatePlayerName()));
  };

  return (
    <div className={style.editor}>
      <FieldLabel text="Name shown to other players" />
      <ThemedFormLine>
        <ThemedInput
          size="fill"
          label="Player name"
          value={name}
          onInput={(event) => onChange(event.currentTarget.value)}
        />
      </ThemedFormLine>
      <div className={style.suggestions}>
        <FieldLabel text="Or take one of these">
          <button
            className={style.more}
            onClick={() => setSuggestions(generateSuggestions())}
          >
            <RefreshIcon />
            More
          </button>
        </FieldLabel>
        {suggestions.map((suggestion, index) => (
          <button
            key={index}
            className={style.suggestion}
            onClick={() => swapWithSuggestion(index, suggestion)}
          >
            {suggestion}
          </button>
        ))}
      </div>
    </div>
  );
};
