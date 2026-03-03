import express, { NextFunction, Request, Response } from "express";
import cors from "cors";
import previewRouter from "./routes/preview";
import llmRouter from "./routes/llm";

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json({ limit: "1mb" }));

// Health probe — used by Docker healthcheck and load balancers
app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/preview", previewRouter);
app.use("/api/llm", llmRouter);

// Global error handler
// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error("[Error]", err.message);
  res.status(500).json({ error: "Internal server error" });
});

app.listen(PORT, () => {
  console.log(`Backend running at http://localhost:${PORT}`);
});
