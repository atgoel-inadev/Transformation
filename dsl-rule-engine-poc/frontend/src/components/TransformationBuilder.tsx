import React from "react";
import { Operation, OperationType } from "../types/dsl";

const OPERATION_TYPES: OperationType[] = [
  "trim",
  "remove_prefix",
  "remove_suffix",
  "remove_pattern",
  "remove_after",
  "replace_pattern",
];

function createDefaultOperation(type: OperationType): Operation {
  switch (type) {
    case "trim":
      return { type: "trim" };
    case "remove_prefix":
      return { type: "remove_prefix", value: "" };
    case "remove_suffix":
      return { type: "remove_suffix", value: "" };
    case "remove_pattern":
      return { type: "remove_pattern", pattern: "", flags: "g" };
    case "remove_after":
      return { type: "remove_after", delimiter: "" };
    case "replace_pattern":
      return { type: "replace_pattern", pattern: "", replaceWith: "", flags: "g" };
  }
}

interface OperationEditorProps {
  operation: Operation;
  index: number;
  onChange: (index: number, op: Operation) => void;
  onRemove: (index: number) => void;
}

function OperationEditor({ operation, index, onChange, onRemove }: OperationEditorProps) {
  const handleTypeChange = (type: OperationType) => {
    onChange(index, createDefaultOperation(type));
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const patch = (partial: Record<string, unknown>) => {
    onChange(index, { ...operation, ...partial } as Operation);
  };

  return (
    <div className="operation-row">
      <span className="op-index">{index + 1}.</span>

      <select
        value={operation.type}
        onChange={(e) => handleTypeChange(e.target.value as OperationType)}
      >
        {OPERATION_TYPES.map((t) => (
          <option key={t} value={t}>
            {t}
          </option>
        ))}
      </select>

      {(operation.type === "remove_prefix" || operation.type === "remove_suffix") && (
        <input
          placeholder="value"
          value={operation.value}
          onChange={(e) => patch({ value: e.target.value })}
        />
      )}

      {operation.type === "remove_pattern" && (
        <>
          <input
            placeholder="pattern (regex)"
            value={operation.pattern}
            onChange={(e) => patch({ pattern: e.target.value })}
          />
          <input
            placeholder="flags (e.g. gi)"
            value={operation.flags ?? ""}
            onChange={(e) => patch({ flags: e.target.value })}
            style={{ width: 80 }}
          />
        </>
      )}

      {operation.type === "remove_after" && (
        <input
          placeholder="delimiter"
          value={operation.delimiter}
          onChange={(e) => patch({ delimiter: e.target.value })}
        />
      )}

      {operation.type === "replace_pattern" && (
        <>
          <input
            placeholder="pattern (regex)"
            value={operation.pattern}
            onChange={(e) => patch({ pattern: e.target.value })}
          />
          <input
            placeholder="replace with"
            value={operation.replaceWith}
            onChange={(e) => patch({ replaceWith: e.target.value })}
          />
          <input
            placeholder="flags"
            value={operation.flags ?? ""}
            onChange={(e) => patch({ flags: e.target.value })}
            style={{ width: 80 }}
          />
        </>
      )}

      <button className="btn-remove" onClick={() => onRemove(index)} title="Remove step">
        ✕
      </button>
    </div>
  );
}

interface Props {
  operations: Operation[];
  onChange: (ops: Operation[]) => void;
}

export function TransformationBuilder({ operations, onChange }: Props) {
  const addOperation = () => {
    onChange([...operations, { type: "trim" }]);
  };

  const updateOperation = (index: number, op: Operation) => {
    const updated = [...operations];
    updated[index] = op;
    onChange(updated);
  };

  const removeOperation = (index: number) => {
    onChange(operations.filter((_, i) => i !== index));
  };

  return (
    <div className="section">
      <h2>Transformation Steps</h2>

      {operations.length === 0 && (
        <p className="empty-hint">No steps yet. Add one below or use the AI Copilot.</p>
      )}

      {operations.map((op, i) => (
        <OperationEditor
          key={i}
          operation={op}
          index={i}
          onChange={updateOperation}
          onRemove={removeOperation}
        />
      ))}

      <button className="btn-add" onClick={addOperation}>
        + Add Step
      </button>

      {operations.length > 0 && (
        <div className="dsl-preview">
          <h3>Generated DSL (read-only)</h3>
          <pre>{JSON.stringify(operations, null, 2)}</pre>
        </div>
      )}
    </div>
  );
}
