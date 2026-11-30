# Bindery Standalone MCP Server Package

This package contains:

- `server/index.js` (the bundled Bindery MCP server)
- `README.md` (this file)

## Install in any MCP client

1. Unzip this archive to a stable folder on your machine.
2. In your MCP client, add a new MCP server.
   - eg. in ChatGPT Work -> **Settings** -> **Plug-ins** -> **MCPs** tab
3. Use the following values:
   - Command: `node`
   - Args: absolute path to `server/index.js` in the folder you unzipped, followed by your options
4. Configure at least one book, as args (preferred) or environment variables. See below.

Example args:

```text
C:\tools\bindery-mcp-server\server\index.js --book MyNovel=D:\Writing\MyNovel --mcp-location C:\tools
```

## Options

Every option can be passed as a command-line arg or as an environment variable. An arg overrides the matching environment variable. Prefer args: some hosts (for example recent ChatGPT desktop app builds) do not pass environment variables to MCP servers.

Value args accept `--arg value` or `--arg=value`. Boolean args mean `true` when given alone, or take an explicit `true`/`false`. Numeric args take a whole number (`--ollama-retries` may be `0`; the others must be at least `1`). Invalid and unknown args are ignored with a warning on stderr; an invalid numeric environment variable falls back to the default.

| Arg | Environment variable | Description |
|---|---|---|
| `--book Name=path` (repeatable) or `--books "A=path;B=path"` | `BINDERY_BOOKS` | **Required.** Books to expose. `--book` entries are added to `BINDERY_BOOKS`; for a book name in both, `--book` wins. Example: `MyBook=C:\Users\Me\MyBook;MyNovel=D:\Writing\MyNovel` |
| `--ollama-url <url>` | `BINDERY_OLLAMA_URL` | Ollama endpoint for semantic reranking/full semantic search. Example: `http://localhost:11434` |
| `--enable-semantic-index` | `BINDERY_ENABLE_SEMANTIC_INDEX` | `true` to enable full semantic index builds via `index_build`. Default: `false` |
| `--default-search-mode <mode>` | `BINDERY_DEFAULT_SEARCH_MODE` | `lexical`, `semantic_rerank`, or `full_semantic`. Default: `lexical` |
| `--mcp-location <folder>` | `BINDERY_MCP_LOCATION` | Stable folder where `bindery_download_latest_mcp` downloads and unpacks the latest standalone ZIP |
| `--ollama-model <name>` | `BINDERY_OLLAMA_MODEL` | Embedding model. Default: `nomic-embed-text` |
| `--ollama-timeout-ms <n>` | `BINDERY_OLLAMA_TIMEOUT_MS` | Ollama request timeout. Default: `15000` |
| `--ollama-retries <n>` | `BINDERY_OLLAMA_RETRIES` | Ollama retries. Default: `1` |
| `--ollama-concurrency <n>` | `BINDERY_OLLAMA_CONCURRENCY` | Parallel embedding requests. Default: `4` |
| `--embedding-max-chars <n>` | `BINDERY_EMBEDDING_MAX_CHARS` | Max characters per embedded chunk. Default: `4000` |
| `--default-topk <n>` | `BINDERY_DEFAULT_TOPK` | Default search result count. Default: `10` |
| `--max-response-bytes <n>` | `BINDERY_MAX_RESPONSE_BYTES` | Search response size cap. Default: `60000` |
| `--snippet-max-chars <n>` | `BINDERY_SNIPPET_MAX_CHARS` | Search snippet length. Default: `1600` |
| `--disable-update-cache` | `BINDERY_DISABLE_UPDATE_CACHE` | Always re-check the latest release instead of caching it for an hour |
| `--bindery-version <x.y.z>` | `BINDERY_VERSION` | Override the reported installed version |

## Notes

- Keep the unzipped folder in place after configuring the MCP server.
- If Node is not on PATH, use the absolute path to the Node executable as Command.
- If Node is not installed at all you can get it from https://nodejs.org/
- This package is suitable for any MCP client that supports executable command + arguments (for example ChatGPT Work or LM Studio).
