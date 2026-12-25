import { FlexCenter } from '../flex-center';
import { ThemedFormLabel, ThemedInput } from '../themed-form';

export const PositionNameInput = ({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) => {
  return (
    <FlexCenter>
      <ThemedFormLabel>Name:</ThemedFormLabel>
      <ThemedInput
        size="long"
        value={value}
        placeholder="Untitled"
        onInput={(e) => onChange(e.currentTarget.value)}
      />
    </FlexCenter>
  );
};
