import { useLayoutEffect, useRef, useState, type InputHTMLAttributes } from "react";
import { formatNumericInput, getCaretPosition, normalizeNumericInput } from "../domain/household";

type NumberInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "value" | "defaultValue" | "onChange"> & {
  value?: string;
  defaultValue?: string | number;
  onChange?: (value: string) => void;
};

export function NumberInput({
  value,
  defaultValue,
  onChange,
  ...props
}: NumberInputProps) {
  const [uncontrolledValue, setUncontrolledValue] = useState(String(value ?? defaultValue ?? ""));
  const currentValue = value ?? uncontrolledValue;
  const inputRef = useRef<HTMLInputElement>(null);
  const [selection, setSelection] = useState<{ start: number; end: number } | null>(null);

  useLayoutEffect(() => {
    if (!selection || !inputRef.current) return;
    const formattedValue = formatNumericInput(currentValue);
    inputRef.current.setSelectionRange(
      getCaretPosition(formattedValue, selection.start),
      getCaretPosition(formattedValue, selection.end),
    );
    setSelection(null);
  }, [currentValue, selection]);

  return <input
    {...props}
    ref={inputRef}
    type="text"
    inputMode="decimal"
    value={formatNumericInput(currentValue)}
    onChange={(event) => {
      const input = event.currentTarget;
      const rawValue = input.value;
      const start = input.selectionStart ?? rawValue.length;
      const end = input.selectionEnd ?? start;
      const nextValue = normalizeNumericInput(rawValue);
      setSelection({
        start: normalizeNumericInput(rawValue.slice(0, start)).length,
        end: normalizeNumericInput(rawValue.slice(0, end)).length,
      });
      if (value === undefined) setUncontrolledValue(nextValue);
      onChange?.(nextValue);
    }}
  />;
}
