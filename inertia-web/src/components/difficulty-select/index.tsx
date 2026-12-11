import { Difficulty } from 'inertia-core';
import style from './style.module.scss';
import { FlexCenter } from '../flex-center';
import { ThemedSelect } from '../themed-form';
import { DIFFICULTY_OPTIONS } from '../../utils/difficulty';

export const DifficultySelect = ({
  label,
  value,
  onChange,
}: {
  label: string;
  value: Difficulty;
  onChange: (value: Difficulty) => void;
}) => (
  <div className={style.difficultySelection}>
    <FlexCenter expand justify="space-between">
      <span>{label}</span>
      <ThemedSelect
        options={DIFFICULTY_OPTIONS}
        value={value}
        onChange={onChange}
      />
    </FlexCenter>
  </div>
);

export const DifficultyRangeSelect = ({
  minDifficulty,
  setMinDifficulty,
  maxDifficulty,
  setMaxDifficulty,
}: {
  minDifficulty: Difficulty;
  setMinDifficulty: (value: Difficulty) => void;
  maxDifficulty: Difficulty;
  setMaxDifficulty: (value: Difficulty) => void;
}) => (
  <>
    <DifficultySelect
      label="Min difficulty:"
      value={minDifficulty}
      onChange={setMinDifficulty}
    />
    <DifficultySelect
      label="Max difficulty:"
      value={maxDifficulty}
      onChange={setMaxDifficulty}
    />
  </>
);
