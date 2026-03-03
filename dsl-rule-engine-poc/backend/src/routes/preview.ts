import { Router, Request, Response } from "express";
import { validatePreviewRequest } from "../validation/schemaValidator";
import { executeTransformation } from "../engine/dslExecutor";

const router = Router();

router.post("/", (req: Request, res: Response) => {
  const valid = validatePreviewRequest(req.body);
  if (!valid) {
    res.status(400).json({
      error: "Invalid request",
      details: validatePreviewRequest.errors,
    });
    return;
  }

  const { rule, payload } = req.body;
  const fieldValue = payload[rule.field];

  if (fieldValue === undefined) {
    res.status(400).json({ error: `Field '${rule.field}' not found in payload` });
    return;
  }

  if (typeof fieldValue !== "string") {
    res.status(400).json({ error: `Field '${rule.field}' must be a string` });
    return;
  }

  try {
    const result = executeTransformation(fieldValue, rule.operations);
    res.json({ result });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Execution error";
    res.status(400).json({ error: message });
  }
});

export default router;
