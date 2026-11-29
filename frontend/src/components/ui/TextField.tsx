import { INPUT_CLASS, LABEL_CLASS } from "./input-styles";

export function TextField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label className={LABEL_CLASS}>
      {label}
      <input
        type="text"
        className={INPUT_CLASS}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}
