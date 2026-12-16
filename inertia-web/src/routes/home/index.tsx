import RefreshIcon from '@material-symbols/svg-600/outlined/refresh.svg';
import KeyboardArrowDownIcon from '@material-symbols/svg-600/outlined/keyboard_arrow_down.svg';
import KeyboardArrowUpIcon from '@material-symbols/svg-600/outlined/keyboard_arrow_up.svg';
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
    </>
  );
};

const MultiplayerSection = () => {
  const [isStartOptionsExpanded, setIsStartOptionsExpanded] = useState(false);
  const difficultyRange = useDifficultyRange('Easiest', 'Hard');
  const { minDifficulty, maxDifficulty } = difficultyRange;
  const [joinGameInput, setJoinGameInput] = useState('');
  const { random: randomRoomId, reset: resetRandomRoomId } = useRandom({
    start: 0,
    end: 999_999,
  });

  const StartOptionsIcon = isStartOptionsExpanded
    ? KeyboardArrowUpIcon
    : KeyboardArrowDownIcon;

  return (
    <>
      <Divider text={'Multiplayer'} />
      <ThemedFormLine>
        <ThemedLinkButton
          path={`/room/${randomRoomId}`}
          search={{ minDifficulty, maxDifficulty }}
          onClick={() => setTimeout(resetRandomRoomId, 0)}
        >
          Start Game
        </ThemedLinkButton>
        <ThemedButton
          onClick={() => {
            setIsStartOptionsExpanded(!isStartOptionsExpanded);
          }}
        >
          <StartOptionsIcon />
        </ThemedButton>
      </ThemedFormLine>
      <FullWidth>
        <Expandable expanded={isStartOptionsExpanded}>
          <Inset>
            <DifficultyRangeSelect {...difficultyRange} />
          </Inset>
        </Expandable>
      </FullWidth>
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
