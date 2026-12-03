"use client";

type AutoSubmitSelectProps = {
  name: string;
  defaultValue?: string;
  children: React.ReactNode;
  className?: string;
  ariaLabel?: string;
};

export function AutoSubmitSelect({
  name,
  defaultValue,
  children,
  className = "select",
  ariaLabel,
}: AutoSubmitSelectProps) {
  return (
    <select
      name={name}
      defaultValue={defaultValue}
      className={className}
      aria-label={ariaLabel}
      onChange={(event) => event.currentTarget.form?.requestSubmit()}
    >
      {children}
    </select>
  );
}
