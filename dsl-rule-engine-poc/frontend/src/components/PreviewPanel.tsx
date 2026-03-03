import React, { useState } from "react";
import { previewTransformation } from "../api/client";
import { TransformationRule } from "../types/dsl";

interface Props {
  rule: TransformationRule;
}

const EXAMPLE_PAYLOADS: Record<string, string> = {
  productCode: JSON.stringify({ productCode: "INV-2024-00123" }, null, 2),
  customerName: JSON.stringify({ customerName: "  John Doe  " }, null, 2),
  email: JSON.stringify({ email: "user+tag@example.com" }, null, 2),
};

export function PreviewPanel({ rule }: Props) {
  const [payloadText, setPayloadText] = useState(EXAMPLE_PAYLOADS[rule.field] ?? EXAMPLE_PAYLOADS.productCode);
  const [result, setResult] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Update example payload when field changes
  React.useEffect(() => {
    setPayloadText(EXAMPLE_PAYLOADS[rule.field] ?? `{ "${rule.field}": "" }`);
    setResult(null);
    setError(null);
  }, [rule.field]);

  const runPreview = async () => {
    setLoading(true);
    setError(null);
    setResult(null);

    let payload: Record<string, string>;
    try {
      payload = JSON.parse(payloadText);
    } catch {
      setError("Payload is not valid JSON");
      setLoading(false);
      return;
    }

    try {
      const response = await previewTransformation(rule, payload);
      setResult(response.result);
    } catch (e: unknown) {
      const msg =
        (e as { response?: { data?: { error?: string } }; message?: string })?.response?.data
          ?.error ?? (e as { message?: string })?.message ?? "Unknown error";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="section">
      <h2>Live Preview</h2>

      <div className="preview-grid">
        <div>
          <label className="field-label">Payload JSON</label>
          <textarea
            rows={6}
            className="payload-input"
            value={payloadText}
            onChange={(e) => {
              setPayloadText(e.target.value);
              setResult(null);
            }}
          />
        </div>

        <div>
          <label className="field-label">Transformed Result</label>
          <div className={`result-box ${result !== null ? "has-result" : ""}`}>
            {result !== null ? (
              result
            ) : (
              <span className="placeholder">Run preview to see output…</span>
            )}
          </div>
        </div>
      </div>

      {error && <div className="error">{error}</div>}

      <button className="btn-primary" onClick={runPreview} disabled={loading || rule.operations.length === 0}>
        {loading ? "Running…" : "Preview"}
      </button>

      {rule.operations.length === 0 && (
        <span className="preview-hint"> — Add at least one transformation step first</span>
      )}
    </div>
  );
}
