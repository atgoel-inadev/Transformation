#!/bin/sh
# Ollama custom entrypoint:
#   1. Start the Ollama server daemon
#   2. Wait until the REST API is accepting requests
#   3. Pull the target model if not already cached
#   4. Hand control back to the server process

set -e

MODEL="${OLLAMA_MODEL:-phi3}"

echo "[ollama] Starting server (model=${MODEL})..."

# Start server in background; capture PID so we can wait on it
ollama serve &
SERVER_PID=$!

# Poll until the API is ready (max ~60s)
RETRIES=30
until ollama list > /dev/null 2>&1; do
  RETRIES=$((RETRIES - 1))
  if [ "$RETRIES" -le 0 ]; then
    echo "[ollama] ERROR: Server did not become ready in time. Exiting."
    exit 1
  fi
  echo "[ollama] Waiting for server to be ready..."
  sleep 2
done

echo "[ollama] Server is ready."

# Pull the model only if it is not already stored in the volume
if ollama list 2>/dev/null | grep -q "^${MODEL}"; then
  echo "[ollama] Model '${MODEL}' already cached — skipping pull."
else
  echo "[ollama] Pulling model '${MODEL}' (first run — may take several minutes)..."
  ollama pull "${MODEL}"
  echo "[ollama] Model '${MODEL}' downloaded successfully."
fi

echo "[ollama] Ready. Serving ${MODEL} at :11434"

# Wait on the background server process (keeps the container alive)
wait $SERVER_PID
