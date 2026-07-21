interface Props {
  label: string;
  options: readonly string[];
  selected: string[];
  onChange: (next: string[]) => void;
  single?: boolean; // 난이도처럼 하나만 고르는 경우
}

export default function TagPicker({
  label,
  options,
  selected,
  onChange,
  single,
}: Props) {
  function toggle(opt: string) {
    if (single) {
      onChange(selected.includes(opt) ? [] : [opt]);
      return;
    }
    onChange(
      selected.includes(opt)
        ? selected.filter((s) => s !== opt)
        : [...selected, opt]
    );
  }

  return (
    <div className="tagpicker">
      <div className="tagpicker__label">{label}</div>
      <div className="chips">
        {options.map((opt) => (
          <button
            type="button"
            key={opt}
            className={`chip ${selected.includes(opt) ? "chip--on" : ""}`}
            onClick={() => toggle(opt)}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}
