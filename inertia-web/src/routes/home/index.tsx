import AddIcon from '@material-symbols/svg-600/outlined/add.svg';
import AllInclusiveIcon from '@material-symbols/svg-600/outlined/all_inclusive.svg';
import ArrowForwardIcon from '@material-symbols/svg-600/outlined/arrow_forward.svg';
import LoginIcon from '@material-symbols/svg-600/outlined/login.svg';
import PlanetIcon from '@material-symbols/svg-600/outlined/planet.svg';
import PlayArrowIcon from '@material-symbols/svg-600/outlined/play_arrow.svg';
import { Difficulty } from 'inertia-core';
import { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import style from './style.module.scss';
import { savePlayerName, getPlayerName } from '../../utils/storage';
import { DailyCard } from '../../components/daily-card';
import { Divider } from '../../components/divider';
import { FlexCenter } from '../../components/flex-center';
import {
  ThemedFormLabel,
  ThemedFormLine,
  ThemedInput,
  ThemedLinkButton,
} from '../../components/themed-form';
import { Actor, ActorCorners } from '../../components/actor';
import { NameEditor } from '../../components/name-editor';
import { DIFFICULTIES } from '../../utils/difficulty';
import { MenuLayout } from '../../components/menu-layout';
import {
  MenuLinkRow,
  MenuList,
  MenuPopoverRow,
  MenuRowPair,
} from '../../components/menu-list';
import { UpdateTag } from '../../components/update-tag';
import { PillRangeSelect, Range } from '../../components/pill-range-select';

const DEFAULT_DIFFICULTIES: Range<Difficulty> = { min: 'Easiest', max: 'Hard' };

const toDifficultySearch = ({ min, max }: Range<Difficulty>) => ({
  minDifficulty: min,
  maxDifficulty: max,
});

const DifficultyRangeLinkButton = ({
  children,
  path,
}: {
  children: ComponentChildren;
  path: string;
}) => {
  const [difficulties, setDifficulties] = useState(DEFAULT_DIFFICULTIES);

  return (
    <>
      <div>
        <ThemedFormLabel above>Difficulty</ThemedFormLabel>
        <PillRangeSelect
          ariaLabel="Difficulty"
          options={DIFFICULTIES}
          value={difficulties}
          onChange={setDifficulties}
        />
      </div>
      <ThemedFormLine fill>
        <ThemedLinkButton path={path} search={toDifficultySearch(difficulties)}>
          {children}
        </ThemedLinkButton>
      </ThemedFormLine>
    </>
  );
};

const JoinRoomForm = () => {
  const [roomNumber, setRoomNumber] = useState('');

  return (
    <div>
      <ThemedFormLabel above>Room number</ThemedFormLabel>
      <ThemedFormLine fill>
        <ThemedInput
          numeric
          value={roomNumber}
          onInput={(e) => setRoomNumber(e.currentTarget.value)}
          placeholder="Room #"
        />
        <ThemedLinkButton path={`/room/${roomNumber}`} disabled={!roomNumber}>
          Join
          <ArrowForwardIcon />
        </ThemedLinkButton>
      </ThemedFormLine>
    </div>
  );
};

const SoloSection = () => (
  <>
    <Divider text="Solo" />
    <MenuList>
      <MenuPopoverRow
        icon={<AllInclusiveIcon />}
        name="Practice"
        description="Endless puzzles"
      >
        <DifficultyRangeLinkButton path="/practice">
          <PlayArrowIcon />
          Start Practice
        </DifficultyRangeLinkButton>
      </MenuPopoverRow>
    </MenuList>
  </>
);

const SpaceRaceSection = () => (
  <>
    <Divider text="Space Race" />
    <MenuList>
      <MenuRowPair>
        <MenuPopoverRow
          above
          icon={<AddIcon />}
          name="Start Room"
          description="Host a live race"
        >
          <DifficultyRangeLinkButton path="/new-room">
            <AddIcon />
            Create Room
          </DifficultyRangeLinkButton>
        </MenuPopoverRow>
        <Divider vertical />
        <MenuPopoverRow
          above
          icon={<LoginIcon />}
          name="Join Room"
          description="Enter a live race"
        >
          <JoinRoomForm />
        </MenuPopoverRow>
      </MenuRowPair>
    </MenuList>
  </>
);

const SettingsSection = () => {
  const [name, setName] = useState(getPlayerName);

  const changeName = (newName: string) => {
    setName(newName);
    savePlayerName(newName);
  };

  return (
    <div className={style.settings}>
      <MenuList>
        <MenuPopoverRow
          above
          icon={
            <Actor
              class={style.avatar}
              color="yellow"
              corners={ActorCorners.SQUARER}
              selected={false}
            />
          }
          name={name}
          description="Settings"
        >
          <NameEditor name={name} onChange={changeName} />
          <MenuList>
            <MenuLinkRow
              path="/starfield-settings"
              icon={<PlanetIcon />}
              name="Starfield"
              description="Change the view outside"
            />
          </MenuList>
        </MenuPopoverRow>
      </MenuList>
    </div>
  );
};

export const Home = () => (
  <MenuLayout>
    <UpdateTag>The "Practice Makes Perfect" Update</UpdateTag>
    <DailyCard />
    <FlexCenter column>
      <SoloSection />
      <SpaceRaceSection />
      <SettingsSection />
    </FlexCenter>
  </MenuLayout>
);
