import AllInclusiveIcon from '@material-symbols/svg-600/outlined/all_inclusive.svg';
import PlayArrowIcon from '@material-symbols/svg-600/outlined/play_arrow.svg';
import RefreshIcon from '@material-symbols/svg-600/outlined/refresh.svg';
import KeyboardArrowDownIcon from '@material-symbols/svg-600/outlined/keyboard_arrow_down.svg';
import KeyboardArrowUpIcon from '@material-symbols/svg-600/outlined/keyboard_arrow_up.svg';
import { Difficulty } from 'inertia-core';
import { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import style from './style.module.scss';
import { savePlayerName, getPlayerName } from '../../utils/storage';
import { generatePlayerName } from '../../utils/player-gen';
import { DailyCard } from '../../components/daily-card';
import { Divider } from '../../components/divider';
import { FlexCenter } from '../../components/flex-center';
import {
  ThemedButton,
  ThemedFormLabel,
  ThemedFormLine,
  ThemedInput,
  ThemedLinkButton,
} from '../../components/themed-form';
import { Expandable } from '../../components/expandable';
import { FullWidth } from '../../components/full-width';
import { DIFFICULTIES } from '../../utils/difficulty';
import { MenuLayout } from '../../components/menu-layout';
import { MenuList, MenuPopoverRow } from '../../components/menu-list';
import { UpdateTag } from '../../components/update-tag';
import { PillRangeSelect, Range } from '../../components/pill-range-select';

const DEFAULT_DIFFICULTIES: Range<Difficulty> = { min: 'Easiest', max: 'Hard' };

const toDifficultySearch = ({ min, max }: Range<Difficulty>) => ({
  minDifficulty: min,
  maxDifficulty: max,
});

const DifficultySelect = ({
  value,
  onChange,
}: {
  value: Range<Difficulty>;
  onChange: (value: Range<Difficulty>) => void;
}) => (
  <div>
    <ThemedFormLabel above>Difficulty</ThemedFormLabel>
    <PillRangeSelect
      ariaLabel="Difficulty"
      options={DIFFICULTIES}
      value={value}
      onChange={onChange}
    />
  </div>
);

const PracticeRow = () => {
  const [difficulties, setDifficulties] = useState(DEFAULT_DIFFICULTIES);

  return (
    <MenuPopoverRow
      icon={<AllInclusiveIcon />}
      name="Practice"
      description="Endless puzzles"
    >
      <div className={style.practice}>
        <DifficultySelect value={difficulties} onChange={setDifficulties} />
        <ThemedFormLine fill>
          <ThemedLinkButton
            path="/practice"
            search={toDifficultySearch(difficulties)}
          >
            <PlayArrowIcon />
            Start Practice
          </ThemedLinkButton>
        </ThemedFormLine>
      </div>
    </MenuPopoverRow>
  );
};

const SoloSection = () => (
  <>
    <Divider text="Solo" />
    <MenuList>
      <PracticeRow />
    </MenuList>
  </>
);

const DifficultyRangeLinkButton = ({
  children,
  path,
}: {
  children: ComponentChildren;
  path: string;
}) => {
  const [isOptionsExpanded, setIsOptionsExpanded] = useState(false);
  const [difficulties, setDifficulties] = useState(DEFAULT_DIFFICULTIES);

  const OptionsIcon = isOptionsExpanded
    ? KeyboardArrowUpIcon
    : KeyboardArrowDownIcon;

  return (
    <>
      <ThemedFormLine>
        <ThemedLinkButton path={path} search={toDifficultySearch(difficulties)}>
          {children}
        </ThemedLinkButton>
        <ThemedButton onClick={() => setIsOptionsExpanded(!isOptionsExpanded)}>
          <OptionsIcon />
        </ThemedButton>
      </ThemedFormLine>
      <FullWidth>
        <Expandable expanded={isOptionsExpanded}>
          <div className={style.difficulty}>
            <DifficultySelect value={difficulties} onChange={setDifficulties} />
          </div>
        </Expandable>
      </FullWidth>
    </>
  );
};

const MultiplayerSection = () => {
  const [joinGameInput, setJoinGameInput] = useState('');

  return (
    <>
      <Divider text={'Multiplayer'} />
      <DifficultyRangeLinkButton path="/new-room">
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
      <FullWidth>
        <ThemedFormLabel above>Name</ThemedFormLabel>
        <ThemedFormLine fill>
          <ThemedInput
            value={nameInput}
            onInput={(e) => {
              setNameInput(e.currentTarget.value);
              savePlayerName(e.currentTarget.value);
            }}
          />
          <ThemedButton ariaLabel="Generate name" onClick={generateNewName}>
            <RefreshIcon />
          </ThemedButton>
        </ThemedFormLine>
      </FullWidth>
      <div className={style.starfieldSettings}>
        <ThemedLinkButton path="/starfield-settings">
          Starfield Settings
        </ThemedLinkButton>
      </div>
    </>
  );
};

export const Home = () => (
  <MenuLayout>
    <UpdateTag>The "Practice Makes Perfect" Update</UpdateTag>
    <DailyCard />
    <FlexCenter column>
      <SoloSection />
      <MultiplayerSection />
      <SettingsSection />
    </FlexCenter>
  </MenuLayout>
);
