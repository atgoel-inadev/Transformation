FROM ollama/ollama:latest

# Model to pull on first run (overridable via docker-compose build args)
ARG OLLAMA_MODEL=phi3
ENV OLLAMA_MODEL=$OLLAMA_MODEL

# Ollama must listen on all interfaces inside the container
ENV OLLAMA_HOST=0.0.0.0

COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

EXPOSE 11434

ENTRYPOINT ["/entrypoint.sh"]
