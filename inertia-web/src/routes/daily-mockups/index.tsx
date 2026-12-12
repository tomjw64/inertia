import { signal } from '@preact/signals';
import classnames from 'classnames';
import {
  apply_solution,
  decode_position,
  decode_solution,
  Position,
} from 'inertia-core';
import { Divider } from '../../components/divider';
import { FlexCenter } from '../../components/flex-center';
import { PanelTitle } from '../../components/panel-title';
import { PlayableBoard } from '../../components/playable-board';
import { AppControls } from '../../components/room-controls';
import { ThemedButton } from '../../components/themed-form';
import { ThemedPanel } from '../../components/themed-panel';
import { Timer } from '../../components/timer';
import { Tray } from '../../components/tray';
import { RenderWhen } from '../../components/utils/RenderWhen';
import { mmssccFormat } from '../../utils/time';
import style from './style.module.scss';

const POSITION = decode_position(
  'AAQCAhAAAAAQACAQAAAAQgFBIwAEBQIAAQIAEAAAABAQQAgAFUIAAAQAABAgAABAAUABAAiABAACAACWAAAAAgF8jQK_oQ',
)!;
const OPTIMAL = decode_solution('DwApDryoue0hAQ')!;

type Status = 'unsolved' | 'solved' | 'optimal';

type MockState = {
  time: number;
  paused: boolean;
  moves: number;
  best: number | null;
  status: Status;
  attempts: number;
  shareLines: string[];
};

const HEADER = [
  '\u{1F680}\u{1F9D1}\u{200D}\u{1F680} Inertia Daily \u{1F9D1}\u{200D}\u{1F680}\u{1F680}',
  '\u{2B50} 2026-12-12 \u{2B50}',
];

const STATES: Record<string, MockState> = {
  fresh: {
    time: 4210,
    paused: false,
    moves: 0,
    best: null,
    status: 'unsolved',
    attempts: 0,
    shareLines: [],
  },
  progress: {
    time: 83450,
    paused: false,
    moves: 3,
    best: 11,
    status: 'solved',
    attempts: 3,
    shareLines: [
      `\u{1F534} ${mmssccFormat(21320)}`,
      `\u{1F7E1} ${mmssccFormat(52100)}`,
      `\u{1F534} ${mmssccFormat(70990)}`,
    ],
  },
  optimal: {
    time: 124870,
    paused: true,
    moves: OPTIMAL.length,
    best: OPTIMAL.length,
    status: 'optimal',
    attempts: 4,
    shareLines: [
      `\u{1F534} ${mmssccFormat(21320)}`,
      `\u{1F7E1} ${mmssccFormat(52100)}`,
      `\u{1F534} ${mmssccFormat(70990)}`,
      `\u{1F7E2} ${mmssccFormat(124870)}`,
    ],
  },
};

const STATUS_TEXT: Record<Status, string> = {
  unsolved: 'Unsolved',
  solved: 'Solved',
  optimal: 'Optimal',
};

const Stat = ({ label, value }: { label: string; value: string }) => (
  <div className={style.stat}>
    <span className={style.statLabel}>{label}</span>
    <span className={style.statValue}>{value}</span>
  </div>
);

const StatusChip = ({ status }: { status: Status }) => (
  <span className={classnames(style.status, style[status])}>
    {STATUS_TEXT[status]}
  </span>
);

const bestText = (s: MockState) => (s.best === null ? '-' : `${s.best}`);

const CellsStats = ({ s, vertical }: { s: MockState; vertical?: boolean }) => (
  <FlexCenter column>
    <div
      className={style.statsRow}
      style={{ flexDirection: vertical ? 'column' : 'row' }}
    >
      <div className={classnames(style.stat, style.timerCell)}>
        <span className={style.statLabel}>Time</span>
        <Timer time={signal(s.time)} paused={s.paused} />
      </div>
      <Stat label="Moves" value={`${s.moves}`} />
      <Stat label="Best" value={bestText(s)} />
      <Stat label="Tries" value={`${s.attempts}`} />
    </div>
    <StatusChip status={s.status} />
  </FlexCenter>
);

const CenteredStats = ({
  s,
  vertical,
}: {
  s: MockState;
  vertical?: boolean;
}) => (
  <div
    className={style.statsRow}
    style={{ flexDirection: vertical ? 'column' : 'row' }}
  >
    <Stat label="Moves" value={`${s.moves}`} />
    <div className={classnames(style.stat, style.timerCell)}>
      <Timer time={signal(s.time)} paused={s.paused} />
      <StatusChip status={s.status} />
    </div>
    <Stat label="Best" value={bestText(s)} />
  </div>
);

const Stats = ({
  variant,
  s,
  vertical,
}: {
  variant: string;
  s: MockState;
  vertical?: boolean;
}) =>
  variant === 'centered' ? (
    <CenteredStats s={s} vertical={vertical} />
  ) : (
    <CellsStats s={s} vertical={vertical} />
  );

const Actions = ({ s }: { s: MockState }) => (
  <FlexCenter>
    <ThemedButton disabled={s.moves === 0 || s.status === 'optimal'}>
      Reset
    </ThemedButton>
    <ThemedButton disabled={s.attempts === 0}>Results</ThemedButton>
  </FlexCenter>
);

const ResultsModal = ({ s }: { s: MockState }) => (
  <div className={style.overlay}>
    <ThemedPanel>
      <FlexCenter column>
        <PanelTitle>Results</PanelTitle>
        <Divider />
        <Tray expanded inset>
          {[...HEADER, ...s.shareLines].map((line) => (
            <p className={style.shareLine} key={line}>
              {line}
            </p>
          ))}
        </Tray>
        <div className={style.legend}>
          {'\u{1F534}'} No solution {'\u{1F7E1}'} Solved {'\u{1F7E2}'} Optimal
        </div>
        <Divider />
        <FlexCenter wrap>
          <ThemedButton>Copy</ThemedButton>
          <ThemedButton>View Attempts</ThemedButton>
          <ThemedButton>Close</ThemedButton>
        </FlexCenter>
      </FlexCenter>
    </ThemedPanel>
  </div>
);

const Board = ({ position }: { position: Position }) => (
  <PlayableBoard position={position} interactive />
);

export const DailyMockups = () => {
  const params = new URLSearchParams(window.location.search);
  const layout = params.get('layout') ?? 'single';
  const statsVariant = params.get('stats') ?? 'cells';
  const s = STATES[params.get('state') ?? 'progress']!;
  const isModalOpen = params.get('modal') === '1';
  const isLandscape = window.innerWidth > window.innerHeight;

  const position = {
    ...POSITION,
    actor_squares: apply_solution(POSITION, OPTIMAL.slice(0, s.moves)),
  };

  return (
    <>
      <AppControls />
      <RenderWhen when={layout === 'single'}>
        <FlexCenter wrap>
          <ThemedPanel>
            <FlexCenter column>
              <PanelTitle>Daily Puzzle - 2026-12-12</PanelTitle>
              <Divider />
              <Stats variant={statsVariant} s={s} />
              <Divider />
              <Actions s={s} />
            </FlexCenter>
          </ThemedPanel>
          <Board position={position} />
        </FlexCenter>
      </RenderWhen>
      <RenderWhen when={layout === 'split' && !isLandscape}>
        <div className={style.splitColumn}>
          <ThemedPanel>
            <FlexCenter column>
              <PanelTitle>Daily Puzzle - 2026-12-12</PanelTitle>
              <Stats variant={statsVariant} s={s} />
            </FlexCenter>
          </ThemedPanel>
          <Board position={position} />
          <ThemedPanel>
            <Actions s={s} />
          </ThemedPanel>
        </div>
      </RenderWhen>
      <RenderWhen when={layout === 'split' && isLandscape}>
        <FlexCenter>
          <div className={style.landscapeSide}>
            <ThemedPanel>
              <FlexCenter column>
                <PanelTitle>Daily Puzzle - 2026-12-12</PanelTitle>
                <Stats variant={statsVariant} s={s} />
              </FlexCenter>
            </ThemedPanel>
            <ThemedPanel>
              <Actions s={s} />
            </ThemedPanel>
          </div>
          <Board position={position} />
        </FlexCenter>
      </RenderWhen>
      <RenderWhen when={isModalOpen}>
        <ResultsModal s={s} />
      </RenderWhen>
    </>
  );
};
