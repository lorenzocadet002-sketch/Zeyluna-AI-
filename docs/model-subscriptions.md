<!-- Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. -->
# Providers and API keys

Zeyluna AI connects **no personal AI subscription**: no ChatGPT Plus/Pro,
Claude Pro/Max, GitHub Copilot, SuperGrok or X Premium sign-in, and no
local CLI already signed in to a personal account (Claude Code,
OpenCode, Antigravity, Kimi Code…).

## What connects

- **An API key** from a third-party provider, open source or paid: OpenAI,
  Anthropic, Google, OpenRouter, NVIDIA, DeepSeek, Mistral, xAI and the
  other providers in the catalogue.
- **A local or OpenAI-compatible model** hosted by the user
  (Ollama, vLLM, llama.cpp, personal gateway…).

Several keys from the same provider can coexist; each connection is
named and chosen explicitly. No automatic switching between
providers is imposed.

## Credits, balance and limits: on the provider side

Zeyluna holds no credits, resells no access and does not bill for
models. Balance, credits, billing and limits
(requests per minute or per day, tokens per minute or per day, simultaneous
calls) belong to the provider account.

## Usage

**Settings → Usage** shows known runs, tokens and costs by
model and by connection. For keys with generous limits — for example
NVIDIA and its requests per minute — Usage displays the limits
**declared** in the connection settings or **observed** in the
provider response headers. An unknown limit is never
invented: it is shown as managed on the provider side.

See also [Models](./models.md).
