export default function Stepper(props: {
  value: number;
  min: number;
  max: number;
  unit: string;
  compact?: boolean;
  onChange: (n: number) => void;
}) {
  const { value, min, max, unit, onChange, compact } = props;
  return (
    <div className={`stepper ${compact ? 'compact' : ''}`}>
      <button aria-label="meno" onClick={() => onChange(Math.max(min, value - 1))}>−</button>
      <div className="stepper-value">
        <strong className="display">{value}</strong>
        <span>{unit}</span>
      </div>
      <button aria-label="più" onClick={() => onChange(Math.min(max, value + 1))}>+</button>
    </div>
  );
}
