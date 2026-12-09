import RefreshIcon from '@material-symbols/svg-600/outlined/refresh.svg';
import KeyboardArrowDownIcon from '@material-symbols/svg-600/outlined/keyboard_arrow_down.svg';
import KeyboardArrowUpIcon from '@material-symbols/svg-600/outlined/keyboard_arrow_up.svg';
import { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { Difficulty } from 'inertia-core';
import style from './style.module.scss';
import { savePlayerName, getPlayerName } from '../../utils/storage';
import { generatePlayerName } from '../../utils/player-gen';
import { Divider } from '../../components/divider';
import { ThemedPanel } from '../../components/themed-panel';
import { FlexCenter } from '../../components/flex-center';
import {
  ThemedButton,
  ThemedFormLine,
  ThemedInput,
  ThemedLinkButton,
  ThemedSelect,
} from '../../components/themed-form';
import { Tray } from '../../components/tray';
import { FullWidth } from '../../components/full-width';
import { DIFFICULTY_OPTIONS, useDifficultyRange } from '../../utils/difficulty';
import { FullScreen } from '../../components/full-screen';
import { useRandom } from '../../utils/hooks/use-random';
import { UpdateTag } from '../../components/update-tag';

const DifficultyRangeLinkButton = ({
  children,
  getHref,
  onClick,
}: {
  children: ComponentChildren;
  getHref: (minDifficulty: Difficulty, maxDifficulty: Difficulty) => string;
  onClick?: () => void;
}) => {
  const [isOptionsExpanded, setIsOptionsExpanded] = useState(false);
  const { minDifficulty, setMinDifficulty, maxDifficulty, setMaxDifficulty } =
    useDifficultyRange('Easiest', 'Hard');

  const OptionsIcon = isOptionsExpanded
    ? KeyboardArrowUpIcon
    : KeyboardArrowDownIcon;

  return (
    <>
      <ThemedFormLine>
        <ThemedLinkButton
          href={getHref(minDifficulty, maxDifficulty)}
          onClick={onClick}
        >
          {children}
        </ThemedLinkButton>
        <ThemedButton onClick={() => setIsOptionsExpanded(!isOptionsExpanded)}>
          <OptionsIcon />
        </ThemedButton>
      </ThemedFormLine>
      <FullWidth>
        <Tray inset expanded={isOptionsExpanded}>
          <div className={style.difficultySelection}>
            <FlexCenter expand justify="space-between">
              <span>Min difficulty:</span>
              <ThemedSelect
                options={DIFFICULTY_OPTIONS}
                value={minDifficulty}
                onChange={setMinDifficulty}
              />
            </FlexCenter>
          </div>
          <div className={style.difficultySelection}>
            <FlexCenter expand justify="space-between">
              <span>Max difficulty:</span>
              <ThemedSelect
                options={DIFFICULTY_OPTIONS}
                value={maxDifficulty}
                onChange={setMaxDifficulty}
              />
            </FlexCenter>
          </div>
        </Tray>
      </FullWidth>
    </>
  );
};

const difficultyRangeParams = (
  minDifficulty: Difficulty,
  maxDifficulty: Difficulty,
) => new URLSearchParams({ minDifficulty, maxDifficulty }).toString();

const SingleplayerSection = () => {
  return (
    <>
      <Divider text={'Singleplayer'} />
      <ThemedLinkButton href="/daily">Daily Puzzle</ThemedLinkButton>
      <Divider text={'or'} narrow />
      <DifficultyRangeLinkButton
        getHref={(minDifficulty, maxDifficulty) =>
          `/practice?${difficultyRangeParams(minDifficulty, maxDifficulty)}`
        }
      >
        Practice
      </DifficultyRangeLinkButton>
    </>
  );
};

const MultiplayerSection = () => {
  const [joinGameInput, setJoinGameInput] = useState('');
  const { random: randomRoomId, reset: resetRandomRoomId } = useRandom({
    start: 0,
    end: 999_999,
  });

  return (
    <>
      <Divider text={'Multiplayer'} />
      <DifficultyRangeLinkButton
        getHref={(minDifficulty, maxDifficulty) =>
          `/room/${randomRoomId}?${difficultyRangeParams(minDifficulty, maxDifficulty)}`
        }
        onClick={() => setTimeout(resetRandomRoomId, 0)}
      >
        Start Game
      </DifficultyRangeLinkButton>
      <Divider text={'or'} narrow />
      <ThemedFormLine>
        <ThemedLinkButton
          href={`/room/${joinGameInput}`}
          disabled={!joinGameInput}
        >
          Join Game
        </ThemedLinkButton>
        <ThemedInput
          size="short"
          numeric
          value={joinGameInput}
          onInput={(e) => setJoinGameInput(e.currentTarget.value)}
          placeholder="Room #"
        />
      </ThemedFormLine>
    </>
  );
};

const SettingsSection = () => {
  const [nameInput, setNameInput] = useState(() => getPlayerName());

  const generateNewName = () => {
    const generatedName = generatePlayerName();
    setNameInput(generatedName);
    savePlayerName(generatedName);
  };

  return (
    <>
      <Divider text={'Settings'} />
      <FlexCenter>
        <div className={style.nameHeader}>Name:</div>
        <ThemedFormLine>
          <ThemedInput
            value={nameInput}
            onInput={(e) => {
              setNameInput(e.currentTarget.value);
              savePlayerName(e.currentTarget.value);
            }}
          />
          <ThemedButton onClick={generateNewName}>
            <RefreshIcon />
          </ThemedButton>
        </ThemedFormLine>
      </FlexCenter>
      <div className={style.starfieldSettings}>
        <ThemedLinkButton href="/starfield-settings">
          Starfield Settings
        </ThemedLinkButton>
      </div>
    </>
  );
};

export const Home = () => {
  return (
    <FullScreen>
      <FlexCenter expand>
        <ThemedPanel>
          <UpdateTag>The "Leave My Battery Alone" Update</UpdateTag>
          <FlexCenter column>
            <div className={style.title}>Inertia</div>
            <SingleplayerSection />
            <MultiplayerSection />
            <SettingsSection />
          </FlexCenter>
        </ThemedPanel>
      </FlexCenter>
    </FullScreen>
  );
};
