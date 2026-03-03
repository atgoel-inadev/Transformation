import React from "react";

const FIELDS = ["productCode", "customerName", "email"];

interface Props {
  value: string;
  onChange: (field: string) => void;
}

export function FieldSelector({ value, onChange }: Props) {
  return (
    <div className="section">
      <h2>Field Selection</h2>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {FIELDS.map((f) => (
          <option key={f} value={f}>
            {f}
          </option>
        ))}
      </select>
    </div>
  );
}
