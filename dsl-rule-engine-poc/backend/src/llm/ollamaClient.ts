/**
 * Ollama client for local LLM inference via Phi-3 (or any Ollama-hosted model).
 *
 * Uses the Ollama /api/chat endpoint with format:"json" to force structured output.
 * The system prompt strictly constrains the model to return ONLY a valid Operation JSON.
 *
 * No JavaScript is ever returned — the DSL engine never receives executable code.
 */

const OLLAMA_BASE_URL = process.env.OLLAMA_URL ?? "http://localhost:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL ?? "phi3";
const OLLAMA_TIMEOUT_MS = Number(process.env.OLLAMA_TIMEOUT_MS ?? "30000");

// ---------------------------------------------------------------------------
// System prompt — tightly constrains Phi-3 output to valid Operation JSON
// ---------------------------------------------------------------------------

const SYSTEM_PROMPT = `\
You are a transformation rule generator for a data processing DSL.

Your ONLY job is to convert the user's natural language description into ONE JSON object.

Output EXACTLY one of these JSON schemas — no other text, no markdown, no explanation:

{"type":"trim"}
{"type":"remove_prefix","value":"<string>"}
{"type":"remove_suffix","value":"<string>"}
{"type":"remove_pattern","pattern":"<regex>","flags":"g"}
{"type":"remove_after","delimiter":"<string>"}
{"type":"replace_pattern","pattern":"<regex>","replaceWith":"<string>","flags":"g"}

Rules:
- Output ONLY valid JSON. Nothing before or after the JSON object.
- flags must only use characters from the set: g i m s u y
- pattern must be 100 characters or fewer
- If the request is ambiguous, choose the closest operation type

Examples:
User: Remove everything after the dash
Output: {"type":"remove_after","delimiter":"-"}

User: Trim spaces
Output: {"type":"trim"}

User: Remove all digits
Output: {"type":"remove_pattern","pattern":"\\d+","flags":"g"}

User: Replace underscores with dashes
Output: {"type":"replace_pattern","pattern":"_","replaceWith":"-","flags":"g"}

User: Remove the prefix INV-
Output: {"type":"remove_prefix","value":"INV-"}`;

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface OllamaChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface OllamaChatRequest {
  model: string;
  messages: OllamaChatMessage[];
  stream: false;
  format: "json";
  options?: {
    temperature?: number;
    num_predict?: number;
    top_p?: number;
  };
}

interface OllamaChatResponse {
  message: { role: string; content: string };
  done: boolean;
  model: string;
}

// ---------------------------------------------------------------------------
// Errors
// ---------------------------------------------------------------------------

export class OllamaUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "OllamaUnavailableError";
  }
}

export class OllamaInvalidOutputError extends Error {
  constructor(message: string, public readonly raw: string) {
    super(message);
    this.name = "OllamaInvalidOutputError";
  }
}

// ---------------------------------------------------------------------------
// JSON extraction — defensive against models that add markdown fences
// ---------------------------------------------------------------------------

function extractJSON(raw: string): string {
  // Strip markdown code fences if present despite instructions
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenced) return fenced[1].trim();

  // Extract first { ... } block
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start !== -1 && end > start) {
    return raw.slice(start, end + 1);
  }

  return raw.trim();
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Calls Ollama to generate a DSL Operation from a natural-language description.
 *
 * @throws OllamaUnavailableError if Ollama is not running or model is missing
 * @throws OllamaInvalidOutputError if the model returns non-JSON output
 */
export async function callOllama(description: string): Promise<unknown> {
  const requestBody: OllamaChatRequest = {
    model: OLLAMA_MODEL,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: description },
    ],
    stream: false,
    format: "json",
    options: {
      temperature: 0.1,   // Low temp → deterministic output
      num_predict: 128,   // Operations are short — cap token generation
      top_p: 0.9,
    },
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), OLLAMA_TIMEOUT_MS);

  let response: Response;

  try {
    response = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestBody),
      signal: controller.signal,
    });
  } catch (e: unknown) {
    if (e instanceof Error && e.name === "AbortError") {
      throw new OllamaUnavailableError(
        `Ollama request timed out after ${OLLAMA_TIMEOUT_MS / 1000}s`
      );
    }
    // ECONNREFUSED or similar network error
    throw new OllamaUnavailableError(
      `Cannot connect to Ollama at ${OLLAMA_BASE_URL}. ` +
        `Ensure Ollama is running: ollama serve`
    );
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    if (response.status === 404) {
      throw new OllamaUnavailableError(
        `Model '${OLLAMA_MODEL}' not found in Ollama. ` +
          `Pull it first: ollama pull ${OLLAMA_MODEL}`
      );
    }
    throw new OllamaUnavailableError(
      `Ollama API error HTTP ${response.status}: ${body.slice(0, 200)}`
    );
  }

  const data = (await response.json()) as OllamaChatResponse;
  const rawContent = data?.message?.content ?? "";

  if (!rawContent) {
    throw new OllamaInvalidOutputError("Ollama returned empty content", rawContent);
  }

  const jsonText = extractJSON(rawContent);

  try {
    return JSON.parse(jsonText);
  } catch {
    throw new OllamaInvalidOutputError(
      `Ollama output is not valid JSON: ${jsonText.slice(0, 100)}`,
      rawContent
    );
  }
}

export { OLLAMA_MODEL, OLLAMA_BASE_URL };
