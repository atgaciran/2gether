import { useId, useState, type InputHTMLAttributes, type ReactNode } from "react";

interface FloatingInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "placeholder"> {
  label: string;
  value: string;
  rightElement?: ReactNode;
}

export function FloatingInput({
  label,
  value,
  rightElement,
  className = "",
  onFocus,
  onBlur,
  ...rest
}: FloatingInputProps) {
  const id = useId();
  const [focused, setFocused] = useState(false);
  const isFloating = focused || value.length > 0;

  return (
    <div className="relative">
      <input
        id={id}
        value={value}
        placeholder=" "
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        className={`peer w-full rounded-xl border px-3.5 pb-2 pt-5 text-sm outline-none transition-colors ${
          rightElement ? "pr-10" : ""
        } ${className}`}
        style={{
          backgroundColor: "var(--bg-input)",
          borderColor: focused ? "var(--accent)" : "var(--border-subtle)",
          color: "var(--text-primary)",
        }}
        {...rest}
      />

      <label
        htmlFor={id}
        className={`pointer-events-none absolute left-3.5 origin-left select-none bg-transparent transition-all duration-200 ${
          isFloating
            ? "top-1.5 text-[10px] font-medium leading-none"
            : "top-1/2 -translate-y-1/2 text-xs"
        }`}
        style={{
          color: focused ? "var(--accent)" : "var(--text-muted)",
        }}
      >
        {label}
      </label>

      {rightElement && (
        <div className="absolute right-3 top-1/2 -translate-y-1/2">
          {rightElement}
        </div>
      )}
    </div>
  );
}
