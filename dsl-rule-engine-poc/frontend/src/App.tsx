import React, { useState } from "react";
import { FieldSelector } from "./components/FieldSelector";
import { TransformationBuilder } from "./components/TransformationBuilder";
import { LLMPanel } from "./components/LLMPanel";
import { PreviewPanel } from "./components/PreviewPanel";
import { Operation, TransformationRule } from "./types/dsl";

export default function App() {
  const [field, setField] = useState<string>("productCode");
  const [operations, setOperations] = useState<Operation[]>([]);

  const rule: TransformationRule = { field, operations };

  const appendOperation = (op: Operation) => {
    setOperations((prev) => [...prev, op]);
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>DSL Transformation Rule Builder</h1>
        <p className="app-subtitle">
          Build deterministic field transformations — no code execution, no eval
        </p>
      </header>

      <main>
        <FieldSelector value={field} onChange={setField} />
        <TransformationBuilder operations={operations} onChange={setOperations} />
        <LLMPanel onApply={appendOperation} />
        <PreviewPanel rule={rule} />
      </main>
    </div>
  );
}
