import { useLocation } from 'preact-iso';
import { useState } from 'preact/hooks';
import AddIcon from '@material-symbols/svg-600/outlined/add.svg';
import AllInclusiveIcon from '@material-symbols/svg-600/outlined/all_inclusive.svg';
import ArrowForwardIcon from '@material-symbols/svg-600/outlined/arrow_forward.svg';
import LoginIcon from '@material-symbols/svg-600/outlined/login.svg';
import PlanetIcon from '@material-symbols/svg-600/outlined/planet.svg';
import PlayArrowIcon from '@material-symbols/svg-600/outlined/play_arrow.svg';
import { Difficulty } from 'inertia-core';
import style from './style.module.scss';
import { Actor, ActorCorners } from '../../components/actor';
import { DailyCard } from '../../components/daily-card';
import { FieldLabel } from '../../components/field-label';
import { MenuLayout } from '../../components/menu-layout';
import {
  MenuLinkRow,
  MenuList,
  MenuPopoverRow,
  MenuRowPair,
  MenuSection,
} from '../../components/menu-list';
import { NameEditor } from '../../components/name-editor';
import { PillRangeSelect, Range } from '../../components/pill-range-select';
import { PopoverShade } from '../../components/popover';
import { RoomPopoverContent } from '../../components/room-popover-content';
import {
  ThemedButton,
  ThemedFormLine,
  ThemedInput,
  ThemedLinkButton,
} from '../../components/themed-form';
import { UpdateTag } from '../../components/update-tag';
import { RenderWhen } from '../../components/utils/RenderWhen';
import { loadDailyResults } from '../../utils/daily-results';
import { DIFFICULTIES } from '../../utils/difficulty';
import { usePlayerName } from '../../utils/hooks/use-player-name';

type Row = 'practice' | 'startRoom' | 'joinRoom' | 'settings';

type RowState = {
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
};

type Player = ReturnType<typeof usePlayerName>;

const DEFAULT_DIFFICULTIES: Range<Difficulty> = { min: 'Easiest', max: 'Hard' };

const DifficultySelect = ({
  value,
  onChange,
}: {
  value: Range<Difficulty>;
  onChange: (value: Range<Difficulty>) => void;
}) => (
  <PillRangeSelect
    label="Difficulty"
    options={DIFFICULTIES}
    value={value}
    onChange={onChange}
  />
);

const toDifficultySearch = ({ min, max }: Range<Difficulty>) => ({
  minDifficulty: min,
  maxDifficulty: max,
});

const PracticeRow = (rowState: RowState) => {
  const [difficulties, setDifficulties] = useState(DEFAULT_DIFFICULTIES);

  return (
    <MenuPopoverRow
      {...rowState}
      icon={<AllInclusiveIcon />}
      name="Practice"
      description="Endless puzzles"
    >
      <div className={style.practiceOptions}>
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

const StartRoomRow = ({
  player,
  ...rowState
}: RowState & { player: Player }) => {
  const [difficulties, setDifficulties] = useState(DEFAULT_DIFFICULTIES);

  return (
    <MenuPopoverRow
      {...rowState}
      icon={<AddIcon />}
      name="Start Room"
      description="Host a live race"
    >
      <RoomPopoverContent player={player}>
        <DifficultySelect value={difficulties} onChange={setDifficulties} />
        <ThemedFormLine fill>
          <ThemedLinkButton
            path="/new-room"
            search={toDifficultySearch(difficulties)}
          >
            <AddIcon />
            Create Room
          </ThemedLinkButton>
        </ThemedFormLine>
      </RoomPopoverContent>
    </MenuPopoverRow>
  );
};

const JoinRoomRow = ({
  player,
  ...rowState
}: RowState & { player: Player }) => {
  const { route } = useLocation();
  const [roomId, setRoomId] = useState('');

  return (
    <MenuPopoverRow
      {...rowState}
      icon={<LoginIcon />}
      name="Join Room"
      description="Enter a live race"
    >
      <RoomPopoverContent player={player}>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            route(`/room/${roomId}`);
          }}
        >
          <FieldLabel text="Room number" />
          <ThemedFormLine fill>
            <ThemedInput
              numeric
              label="Room number"
              placeholder="Room #"
              value={roomId}
              onInput={(event) => setRoomId(event.currentTarget.value)}
            />
            <ThemedButton disabled={!roomId}>
              Join
              <ArrowForwardIcon />
            </ThemedButton>
          </ThemedFormLine>
        </form>
      </RoomPopoverContent>
    </MenuPopoverRow>
  );
};

const SettingsRow = ({
  player,
  ...rowState
}: RowState & { player: Player }) => (
  <MenuPopoverRow
    {...rowState}
    icon={
      <Actor
        class={style.avatar}
        color="yellow"
        corners={ActorCorners.SQUARER}
        selected={false}
      />
    }
    name={player.name}
    description="Settings"
  >
    <div className={style.settingsOptions}>
      <NameEditor
        numSuggestions={3}
        name={player.name}
        onChange={player.updateName}
      />
      <MenuList>
        <MenuLinkRow
          path="/starfield-settings"
          icon={<PlanetIcon />}
          name="Starfield"
          description="Change the view outside"
        />
      </MenuList>
    </div>
  </MenuPopoverRow>
);

export const Home = () => {
  const [now] = useState(() => new Date());
  const [dailyResults] = useState(loadDailyResults);
  const [openRow, setOpenRow] = useState<Row>();
  const player = usePlayerName();

  const closeRow = () => {
    player.replaceBlankName();
    setOpenRow(undefined);
  };

  const getRowState = (row: Row): RowState => ({
    isOpen: openRow === row,
    onOpen: () => setOpenRow(row),
    onClose: closeRow,
  });

  return (
    <MenuLayout>
      <UpdateTag>The "Practice Makes Perfect" Update</UpdateTag>
      <DailyCard now={now} results={dailyResults} />
      <MenuSection title="Solo">
        <PracticeRow {...getRowState('practice')} />
      </MenuSection>
      <MenuSection title="Space Race">
        <MenuRowPair>
          <StartRoomRow player={player} {...getRowState('startRoom')} />
          <JoinRoomRow player={player} {...getRowState('joinRoom')} />
        </MenuRowPair>
      </MenuSection>
      <div className={style.settings}>
        <MenuList>
          <SettingsRow player={player} {...getRowState('settings')} />
        </MenuList>
      </div>
      <RenderWhen when={openRow != null}>
        <PopoverShade onClick={closeRow} />
      </RenderWhen>
    </MenuLayout>
  );
};
