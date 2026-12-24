import { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import CheckIcon from '@material-symbols/svg-600/outlined/check.svg';
import EditIcon from '@material-symbols/svg-600/outlined/edit.svg';
import style from './style.module.scss';
import { NameEditor } from '../name-editor';
import { ThemedButton, ThemedFormLine } from '../themed-form';
import { focusOnMount } from '../../utils/focus-on-mount';
import { usePlayerName } from '../../utils/hooks/use-player-name';

export const RoomPopoverContent = ({
  player,
  children,
}: {
  player: ReturnType<typeof usePlayerName>;
  children: ComponentChildren;
}) => {
  const [isRenaming, setIsRenaming] = useState(false);

  const finishRenaming = () => {
    player.replaceBlankName();
    setIsRenaming(false);
  };

  if (isRenaming) {
    return (
      <div
        key="renaming"
        ref={focusOnMount}
        className={style.content}
        tabIndex={-1}
      >
        <NameEditor
          numSuggestions={2}
          name={player.name}
          onChange={player.updateName}
        />
        <ThemedFormLine fill>
          <ThemedButton onClick={finishRenaming}>
            <CheckIcon />
            Done
          </ThemedButton>
        </ThemedFormLine>
      </div>
    );
  }

  return (
    <div
      key="options"
      ref={focusOnMount}
      className={style.content}
      tabIndex={-1}
    >
      {children}
      <div className={style.playingAs}>
        Playing as
        <button
          className={style.rename}
          aria-label={`Change name, ${player.name}`}
          onClick={() => setIsRenaming(true)}
        >
          <span className={style.name}>{player.name}</span>
          <EditIcon />
        </button>
      </div>
    </div>
  );
};
