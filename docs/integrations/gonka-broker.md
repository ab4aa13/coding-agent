# Gonka Broker coding route

The coding agent uses Gonka Broker as a server-side OpenAI-compatible route when `GONKA_API_KEY` is configured. The key is stored through protected project secrets and is never included in browser bundles, source files, or logs.

## Runtime contract

- Base URL: `https://proxy.gonkabroker.com/v1`
- Chat endpoint: `POST /chat/completions`
- Authentication: `Authorization: Bearer <server-side key>`
- The server sends a documented coding model and `reasoning_effort: "none"`.
- The UI exposes only the automatic route status; model identifiers remain server-side.
- The broker does not support image inputs through this route, so the chat attachment control accepts text and code files only.

## Verification sources

- OpenAI compatibility: https://docs.gonkabroker.com/reference/api-compatibility/
- API keys: https://docs.gonkabroker.com/guides/api-keys/
- Supported models: https://docs.gonkabroker.com/reference/supported-models/
- Developer quickstart: https://gonka.ai/docs/developer/quickstart/

## Current status

The protected replacement key passed a live coding smoke test after runtime synchronization. Provider routing, type checking, tests, and production build are complete. The project remains unpublished.
