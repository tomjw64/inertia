import { signal } from '@preact/signals';
import classnames from 'classnames';
import { apply_solution, decode_position, decode_solution } from 'inertia-core';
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

type Level = 0 | 1 | 2;

type MockState = {
  time: number;
  paused: boolean;
  moves: number;
  best: number | null;
  level: Level;
  attempts: number;
  shareLines: string[];
};

const RED = '\u{1F534}';
const YELLOW = '\u{1F7E1}';
const GREEN = '\u{1F7E2}';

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
    level: 0,
    attempts: 0,
    shareLines: [],
  },
  progress: {
    time: 83450,
    paused: false,
    moves: 3,
    best: 18,
    level: 1,
    attempts: 3,
    shareLines: [
      `${RED} ${mmssccFormat(21320)}`,
      `${YELLOW} ${mmssccFormat(52100)}`,
      `${RED} ${mmssccFormat(70990)}`,
    ],
  },
  optimal: {
    time: 124870,
    paused: true,
    moves: OPTIMAL.length,
    best: OPTIMAL.length,
    level: 2,
    attempts: 4,
    shareLines: [
      `${RED} ${mmssccFormat(21320)}`,
      `${YELLOW} ${mmssccFormat(52100)}`,
      `${RED} ${mmssccFormat(70990)}`,
      `${GREEN} ${mmssccFormat(124870)}`,
    ],
  },
  long: {
    time: 754560,
    paused: false,
    moves: 3,
    best: 18,
    level: 1,
    attempts: 3,
    shareLines: [],
  },
  ace: {
    time: 48120,
    paused: true,
    moves: OPTIMAL.length,
    best: OPTIMAL.length,
    level: 2,
    attempts: 1,
    shareLines: [`${GREEN} ${mmssccFormat(48120)}`],
  },
};

const isAce = (s: MockState) => s.level === 2 && s.attempts === 1;

const bestText = (s: MockState) => (s.best === null ? '-' : `${s.best}`);

const STATS = (s: MockState) => [
  { label: 'Moves', value: `${s.moves}` },
  { label: 'Best', value: bestText(s) },
  { label: 'Tries', value: `${s.attempts}` },
];

const Stat = ({
  label,
  value,
  boxed,
}: {
  label: string;
  value: string;
  boxed?: boolean;
}) => (
  <div className={classnames(style.stat, { [style.boxed]: boxed })}>
    <span className={style.statLabel}>{label}</span>
    <span className={style.statValue}>{value}</span>
  </div>
);

const TimerBlock = ({ s, labeled }: { s: MockState; labeled?: boolean }) => (
  <div
    className={classnames(style.stat, style.timerPlain, {
      [style.timerPaused]: s.paused,
    })}
  >
    <RenderWhen when={!!labeled}>
      <span className={style.statLabel}>Time</span>
    </RenderWhen>
    <Timer time={signal(s.time)} paused={s.paused} />
  </div>
);

const StatsRow = ({ s, variant }: { s: MockState; variant: string }) => {
  const stats = STATS(s).map((stat) => <Stat key={stat.label} {...stat} />);
  const rule = <div className={style.verticalRule} />;
  if (variant === 'twin-trays') {
    return (
      <div className={style.statsRow}>
        <div className={style.inset}>
          <TimerBlock s={s} labeled />
        </div>
        <div className={style.inset}>{stats}</div>
      </div>
    );
  }
  if (variant === 'plain-rule') {
    return (
      <div className={style.statsRow}>
        <TimerBlock s={s} labeled />
        {rule}
        {stats}
      </div>
    );
  }
  if (variant === 'stacked') {
    return (
      <div className={classnames(style.inset, style.stacked)}>
        <TimerBlock s={s} />
        <div className={style.horizontalRule} />
        <div className={style.statsRow}>{stats}</div>
      </div>
    );
  }
  return (
    <div className={style.inset}>
      <TimerBlock s={s} labeled={variant === 'tray-labeled'} />
      {rule}
      {stats}
    </div>
  );
};

const LEVEL_LABELS = ['Unsolved', 'Solved', 'Optimal'];

const levelLabel = (s: MockState, idx: number) =>
  idx === 2 && isAce(s) ? 'Ace!' : LEVEL_LABELS[idx];

const levelClass = (s: MockState) =>
  isAce(s) ? style.ace : [style.unsolved, style.solved, style.optimal][s.level];


const BarMeter = ({ s }: { s: MockState }) => (
  <div className={style.meter}>
    <div className={style.segments}>
      {[0, 1, 2].map((idx) => (
        <div
          key={idx}
          className={classnames(style.segment, {
            [levelClass(s)!]: idx <= s.level,
          })}
        />
      ))}
    </div>
    <div className={style.meterLabels}>
      {[0, 1, 2].map((idx) => (
        <span
          key={idx}
          className={classnames(style.meterLabel, {
            [style.current]: idx === s.level,
            [style.aceText]: idx === 2 && isAce(s),
          })}
        >
          {levelLabel(s, idx)}
        </span>
      ))}
    </div>
  </div>
);

const StepsMeter = ({ s }: { s: MockState }) => (
  <div className={style.meter}>
    <div className={style.steps}>
      {[0, 1, 2].map((idx) => (
        <>
          <RenderWhen when={idx > 0}>
            <div
              className={classnames(style.stepLine, {
                [levelClass(s)!]: idx <= s.level,
              })}
            />
          </RenderWhen>
          <div
            className={classnames(style.stepDot, {
              [levelClass(s)!]: idx <= s.level,
            })}
          />
        </>
      ))}
    </div>
    <div className={style.meterLabels}>
      {[0, 1, 2].map((idx) => (
        <span
          key={idx}
          className={classnames(style.meterLabel, {
            [style.current]: idx === s.level,
            [style.aceText]: idx === 2 && isAce(s),
          })}
        >
          {levelLabel(s, idx)}
        </span>
      ))}
    </div>
  </div>
);

const Actions = ({ s }: { s: MockState }) => (
  <FlexCenter>
    <ThemedButton disabled={s.moves === 0 || s.level === 2}>Reset</ThemedButton>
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
          {RED} No solution {YELLOW} Solved {GREEN} Optimal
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

export const DailyMockups = () => {
  const params = new URLSearchParams(window.location.search);
  const statsVariant = params.get('stats') ?? 'tray';
  const meterVariant = params.get('meter') ?? 'bar';
  const s = STATES[params.get('state') ?? 'progress']!;
  const isModalOpen = params.get('modal') === '1';

  const position = {
    ...POSITION,
    actor_squares: apply_solution(POSITION, OPTIMAL.slice(0, s.moves)),
  };

  return (
    <>
      <AppControls />
      <FlexCenter wrap>
        <ThemedPanel>
          <FlexCenter column>
            <PanelTitle>Daily Puzzle - 2026-12-12</PanelTitle>
            <Divider />
            <StatsRow s={s} variant={statsVariant} />
            {meterVariant === 'steps' ? (
              <StepsMeter s={s} />
            ) : (
              <BarMeter s={s} />
            )}
            <Divider />
            <Actions s={s} />
          </FlexCenter>
        </ThemedPanel>
        <PlayableBoard position={position} interactive />
      </FlexCenter>
      <RenderWhen when={isModalOpen}>
        <ResultsModal s={s} />
      </RenderWhen>
    </>
  );
};
