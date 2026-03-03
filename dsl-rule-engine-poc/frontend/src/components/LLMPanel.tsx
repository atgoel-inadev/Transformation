import React, { useState } from "react";
import { generateFromDescription, LLMResult } from "../api/client";
import { Operation } from "../types/dsl";

interface Props {
  onApply: (op: Operation) => void;
}

export function LLMPanel({ onApply }: Props) {
  const [description, setDescription] = useState("");
  const [result, setResult] = useState<LLMResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = async () => {
    if (!description.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const llmResult = await generateFromDescription(description.trim());
      setResult(llmResult);
    } catch (e: unknown) {
      const msg =
        (e as { response?: { data?: { error?: string } }; message?: string })?.response?.data
          ?.error ?? (e as { message?: string })?.message ?? "Unknown error";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const apply = () => {
    if (!result) return;
    onApply(result.operation);
    setResult(null);
    setDescription("");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      generate();
    }
  };

  return (
    <div className="section">
      <h2>AI Copilot</h2>
      <p className="section-hint">
        Describe a transformation in plain English. The AI returns a structured DSL operation — no
        code execution. Press Ctrl+Enter to generate.
      </p>

      <div className="llm-input-row">
        <textarea
          rows={3}
          placeholder={`e.g. "Remove everything after the dash"\n     "Strip leading and trailing spaces"\n     "Replace dashes with underscores"`}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <button
          className="btn-primary"
          onClick={generate}
          disabled={loading || !description.trim()}
        >
          {loading ? "Generating…" : "Generate"}
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      {result && (
        <div className="llm-result">
          <div className="llm-result-header">
            <h3>Generated Operation</h3>
            <span className={`llm-source-badge ${result.source}`}>
              {result.source === "ollama" ? "Phi-3 via Ollama" : "Mock (Ollama offline)"}
            </span>
          </div>
          <pre>{JSON.stringify(result.operation, null, 2)}</pre>
          <button className="btn-apply" onClick={apply}>
            Apply to Rule
          </button>
        </div>
      )}
    </div>
  );
}
