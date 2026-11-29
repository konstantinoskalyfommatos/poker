import { INPUT_CLASS, LABEL_CLASS } from "./input-styles";

export function NumberField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className={LABEL_CLASS}>
      {label}
      <input
        type="number"
        className={INPUT_CLASS}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}
