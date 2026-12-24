"use client";

import { SegmentedControl } from "@/components/SegmentedControl";

export function Toggle({
  checked,
  onChange,
  label,
  onLabel,
  offLabel,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  onLabel: string;
  offLabel: string;
}) {
  return (
    <SegmentedControl
      value={checked ? "on" : "off"}
      onChange={(value) => onChange(value === "on")}
      label={label}
      options={[
        { value: "off", label: offLabel },
        { value: "on", label: onLabel },
      ]}
    />
  );
}
