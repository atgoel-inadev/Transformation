import { Router, Request, Response } from "express";
import { validateLLMRequest, validateOperation } from "../validation/schemaValidator";
import { callOllama, OllamaUnavailableError, OllamaInvalidOutputError, OLLAMA_MODEL, OLLAMA_BASE_URL } from "../llm/ollamaClient";
import { mockLLMResponse } from "../llm/mockLLM";
import { Operation } from "../types/dsl";

const router = Router();

// Set USE_OLLAMA=false in .env to force the deterministic mock (useful for CI/testing)
const USE_OLLAMA = process.env.USE_OLLAMA !== "false";

router.post("/", async (req: Request, res: Response) => {
  const valid = validateLLMRequest(req.body);
  if (!valid) {
    res.status(400).json({
      error: "Invalid request",
      details: validateLLMRequest.errors,
    });
    return;
  }

  const { description } = req.body as { description: string };
  let rawOperation: unknown;
  let source: "ollama" | "mock" = "mock";

  if (USE_OLLAMA) {
    try {
      rawOperation = await callOllama(description);
      source = "ollama";
      console.log(`[LLM] Ollama (${OLLAMA_MODEL}@${OLLAMA_BASE_URL}) generated:`, rawOperation);
    } catch (e: unknown) {
      if (e instanceof OllamaUnavailableError) {
        // Graceful degradation: log warning, fall back to mock
        console.warn(`[LLM] Ollama unavailable — ${(e as Error).message}`);
        console.warn("[LLM] Falling back to deterministic mock.");
        rawOperation = mockLLMResponse(description);
        source = "mock";
      } else if (e instanceof OllamaInvalidOutputError) {
        // Model returned something non-JSON — fall back rather than crash
        console.warn(`[LLM] Ollama returned invalid output: ${(e as OllamaInvalidOutputError).raw.slice(0, 100)}`);
        console.warn("[LLM] Falling back to deterministic mock.");
        rawOperation = mockLLMResponse(description);
        source = "mock";
      } else {
        const message = e instanceof Error ? e.message : "LLM processing error";
        res.status(500).json({ error: message });
        return;
      }
    }
  } else {
    rawOperation = mockLLMResponse(description);
    source = "mock";
    console.log("[LLM] Mock mode — generated:", rawOperation);
  }

  // Always validate the operation before returning — never trust LLM output
  const opValid = validateOperation(rawOperation);
  if (!opValid) {
    console.error("[LLM] Schema validation failed:", validateOperation.errors);
    res.status(422).json({
      error: "Generated operation did not pass schema validation. Try rephrasing.",
      source,
    });
    return;
  }

  // Expose source as a response header — keeps the body a clean Operation object
  // so the frontend can pass it directly into the rule without schema conflicts.
  res.setHeader("X-LLM-Source", source);
  res.json(rawOperation as Operation);
});

export default router;
