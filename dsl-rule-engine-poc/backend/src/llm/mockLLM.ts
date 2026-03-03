/**
 * Deterministic mock LLM — used when Ollama is unavailable or disabled.
 * Maps common natural-language patterns to DSL Operations via regex rules.
 * Safe fallback: no network calls, no external dependencies.
 */

import { Operation } from "../types/dsl";

export function mockLLMResponse(description: string): Operation {
  const lower = description.toLowerCase();

  if (
    lower.includes("trim") ||
    lower.includes("whitespace") ||
    lower.includes("leading") ||
    lower.includes("trailing")
  ) {
    return { type: "trim" };
  }

  if (
    lower.includes("remove after") ||
    lower.includes("everything after") ||
    lower.includes("strip after")
  ) {
    const match = lower.match(/after\s+["']?([^\s"']+)["']?/);
    const delimiter = match ? match[1] : "-";
    return { type: "remove_after", delimiter };
  }

  if (
    lower.includes("remove prefix") ||
    lower.includes("strip prefix") ||
    lower.includes("remove the prefix")
  ) {
    const match = lower.match(/prefix\s+["']?([^\s"']+)["']?/);
    const value = match ? match[1] : "prefix-";
    return { type: "remove_prefix", value };
  }

  if (
    lower.includes("remove suffix") ||
    lower.includes("strip suffix") ||
    lower.includes("remove the suffix")
  ) {
    const match = lower.match(/suffix\s+["']?([^\s"']+)["']?/);
    const value = match ? match[1] : "-suffix";
    return { type: "remove_suffix", value };
  }

  if (
    (lower.includes("remove") || lower.includes("strip")) &&
    (lower.includes("number") || lower.includes("digit"))
  ) {
    return { type: "remove_pattern", pattern: "\\d+", flags: "g" };
  }

  if (
    (lower.includes("remove") || lower.includes("strip")) &&
    lower.includes("special")
  ) {
    return { type: "remove_pattern", pattern: "[^a-zA-Z0-9\\s]", flags: "g" };
  }

  if (lower.includes("replace")) {
    const match = lower.match(
      /replace\s+["']?([^\s"']+)["']?\s+with\s+["']?([^\s"']+)["']?/
    );
    if (match) {
      return {
        type: "replace_pattern",
        pattern: match[1],
        replaceWith: match[2],
        flags: "g",
      };
    }
    return { type: "replace_pattern", pattern: "-", replaceWith: "_", flags: "g" };
  }

  if (lower.includes("dash") || lower.includes("hyphen")) {
    return { type: "remove_after", delimiter: "-" };
  }

  if (lower.includes("underscore")) {
    return { type: "remove_after", delimiter: "_" };
  }

  return { type: "trim" };
}
