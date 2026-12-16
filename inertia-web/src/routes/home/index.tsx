import RefreshIcon from '@material-symbols/svg-600/outlined/refresh.svg';
import KeyboardArrowDownIcon from '@material-symbols/svg-600/outlined/keyboard_arrow_down.svg';
import KeyboardArrowUpIcon from '@material-symbols/svg-600/outlined/keyboard_arrow_up.svg';
import { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import style from './style.module.scss';
import { savePlayerName, getPlayerName } from '../../utils/storage';
import { generatePlayerName } from '../../utils/player-gen';
import { Divider } from '../../components/divider';
import { ThemedPanel } from '../../components/themed-panel';
import { FlexCenter } from '../../components/flex-center';
import {
  ThemedButton,
  ThemedFormLabel,
  ThemedFormLine,
  ThemedInput,
  ThemedLinkButton,
} from '../../components/themed-form';
import { Expandable } from '../../components/expandable';
import { Inset } from '../../components/inset';
import { FullWidth } from '../../components/full-width';
import { useDifficultyRange } from '../../utils/difficulty';
import { FullScreen } from '../../components/full-screen';
import { useRandom } from '../../utils/hooks/use-random';
import { UpdateTag } from '../../components/update-tag';
import { DifficultyRangeSelect } from '../../components/difficulty-select';

const SingleplayerSection = () => {
  return (
    <>
      <Divider text={'Singleplayer'} />
      <ThemedLinkButton path="/daily">Daily Puzzle</ThemedLinkButton>
      <Divider text={'or'} narrow />
      <DifficultyRangeLinkButton path="/practice">
        Practice
      </DifficultyRangeLinkButton>
    </>
  );
};

const DifficultyRangeLinkButton = ({
  children,
  path,
  onClick,
}: {
  children: ComponentChildren;
  path: string;
  onClick?: () => void;
}) => {
  const [isOptionsExpanded, setIsOptionsExpanded] = useState(false);
  const difficultyRange = useDifficultyRange('Easiest', 'Hard');
  const { minDifficulty, maxDifficulty } = difficultyRange;

  const OptionsIcon = isOptionsExpanded
    ? KeyboardArrowUpIcon
    : KeyboardArrowDownIcon;

  return (
    <>
      <ThemedFormLine>
        <ThemedLinkButton
          path={path}
          search={{ minDifficulty, maxDifficulty }}
          onClick={onClick}
        >
          {children}
        </ThemedLinkButton>
        <ThemedButton onClick={() => setIsOptionsExpanded(!isOptionsExpanded)}>
          <OptionsIcon />
        </ThemedButton>
      </ThemedFormLine>
      <FullWidth>
        <Expandable expanded={isOptionsExpanded}>
          <Inset>
            <DifficultyRangeSelect {...difficultyRange} />
          </Inset>
        </Expandable>
      </FullWidth>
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
        path={`/room/${randomRoomId}`}
        onClick={() => setTimeout(resetRandomRoomId, 0)}
      >
        Start Game
      </DifficultyRangeLinkButton>
      <Divider text={'or'} narrow />
      <ThemedFormLine>
        <ThemedLinkButton
          path={`/room/${joinGameInput}`}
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
        <ThemedFormLabel>Name:</ThemedFormLabel>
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
        <ThemedLinkButton path="/starfield-settings">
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
          <UpdateTag>The "Kinda Less Annoying Daily" Update</UpdateTag>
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
