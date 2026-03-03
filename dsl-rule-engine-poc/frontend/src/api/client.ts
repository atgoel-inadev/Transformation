import axios from "axios";
import { Operation, TransformationRule } from "../types/dsl";

// In Docker: VITE_API_BASE_URL=/api (nginx proxies to backend)
// In local dev: falls back to the hardcoded dev backend URL
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3001/api",
  timeout: 30000,
});

export async function previewTransformation(
  rule: TransformationRule,
  payload: Record<string, string>
): Promise<{ result: string }> {
  const response = await api.post<{ result: string }>("/preview", { rule, payload });
  return response.data;
}

export interface LLMResult {
  operation: Operation;
  source: "ollama" | "mock";
}

export async function generateFromDescription(description: string): Promise<LLMResult> {
  const response = await api.post<Operation>("/llm", { description });
  const source = (response.headers["x-llm-source"] as string | undefined) ?? "mock";
  return {
    operation: response.data,
    source: source === "ollama" ? "ollama" : "mock",
  };
}
