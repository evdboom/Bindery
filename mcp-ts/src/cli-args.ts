/**
 * Command-line flags of the MCP server: `--book` plus an equivalent for every BINDERY_* env var.
 *
 * Some MCP hosts forward `args` but drop `env` (for example the ChatGPT desktop app when it
 * launches servers through its cloud-connected exec-server), so every env setting can also be
 * passed as a flag. Flag names are the env name without `BINDERY_`, lower-cased, `_` → `-`.
 * Exception: BINDERY_VERSION → `--bindery-version`, since `--version` conventionally prints one.
 *
 *   --ollama-url http://localhost:11434   value flags: `--flag value` or `--flag=value`
 *   --enable-semantic-index               boolean flags: bare means true; `--flag false` also works
 *
 * A flag overrides the matching env var. `--book Name=path` is repeatable and has no env var of
 * its own; registry.ts combines its entries with BINDERY_BOOKS / `--books`, and a `--book` entry
 * wins when both name the same book.
 */

export interface CliEnvFlag {
    readonly flag: string;
    readonly env: string;
    readonly boolean?: true;
    /** Whole-number setting: the flag value must be an integer of at least this value. */
    readonly minInt?: number;
}

export const CLI_ENV_FLAGS: readonly CliEnvFlag[] = [
    { flag: '--books',                 env: 'BINDERY_BOOKS' },
    { flag: '--mcp-location',          env: 'BINDERY_MCP_LOCATION' },
    { flag: '--ollama-url',            env: 'BINDERY_OLLAMA_URL' },
    { flag: '--ollama-model',          env: 'BINDERY_OLLAMA_MODEL' },
    { flag: '--ollama-timeout-ms',     env: 'BINDERY_OLLAMA_TIMEOUT_MS', minInt: 1 },
    { flag: '--ollama-retries',        env: 'BINDERY_OLLAMA_RETRIES', minInt: 0 },
    { flag: '--ollama-concurrency',    env: 'BINDERY_OLLAMA_CONCURRENCY', minInt: 1 },
    { flag: '--embedding-max-chars',   env: 'BINDERY_EMBEDDING_MAX_CHARS', minInt: 1 },
    { flag: '--enable-semantic-index', env: 'BINDERY_ENABLE_SEMANTIC_INDEX', boolean: true },
    { flag: '--default-search-mode',   env: 'BINDERY_DEFAULT_SEARCH_MODE' },
    { flag: '--default-topk',          env: 'BINDERY_DEFAULT_TOPK', minInt: 1 },
    { flag: '--max-response-bytes',    env: 'BINDERY_MAX_RESPONSE_BYTES', minInt: 1 },
    { flag: '--snippet-max-chars',     env: 'BINDERY_SNIPPET_MAX_CHARS', minInt: 1 },
    { flag: '--disable-update-cache',  env: 'BINDERY_DISABLE_UPDATE_CACHE', boolean: true },
    { flag: '--bindery-version',       env: 'BINDERY_VERSION' },
];

const BOOK_FLAG = '--book';

const BOOLEAN_LITERAL = /^(1|0|true|false|yes|no|on|off)$/i;

const WHOLE_NUMBER = /^\d+$/;

/** Parse a whole-number setting; `undefined` when missing, malformed, or below `min`. */
export function parseIntSetting(raw: string | undefined, min: number): number | undefined {
    const trimmed = raw?.trim();
    if (!trimmed || !WHOLE_NUMBER.test(trimmed)) { return undefined; }
    const value = Number(trimmed);
    return Number.isSafeInteger(value) && value >= min ? value : undefined;
}

export interface CliArgs {
    /** Env var name → value, for every recognised env flag (last occurrence wins). */
    values: Record<string, string>;
    /** Raw `Name=path` values of every `--book` flag, in order. */
    books: string[];
    warnings: string[];
}

/** Parse CLI args (without the `node script` prefix). Parsing stops at a bare `--`. */
export function parseCliArgs(args: readonly string[]): CliArgs {
    const byFlag = new Map(CLI_ENV_FLAGS.map(f => [f.flag, f]));
    const values: Record<string, string> = {};
    const books: string[] = [];
    const warnings: string[] = [];

    for (let i = 0; i < args.length; i++) {
        const token = args[i];
        if (token === '--') { break; }
        if (!token.startsWith('--')) { continue; }

        const eq = token.indexOf('=');
        const name = eq === -1 ? token : token.slice(0, eq);
        const inline = eq === -1 ? undefined : token.slice(eq + 1);
        const next = args[i + 1];

        const spec = byFlag.get(name);
        if (!spec && name !== BOOK_FLAG) {
            warnings.push(`Unknown flag ${name} ignored.`);
            continue;
        }

        if (spec?.boolean) {
            if (inline === undefined) {
                const consumeNext = next !== undefined && BOOLEAN_LITERAL.test(next);
                values[spec.env] = consumeNext ? next : 'true';
                if (consumeNext) { i++; }
            } else if (BOOLEAN_LITERAL.test(inline)) {
                values[spec.env] = inline;
            } else {
                warnings.push(`${name} expects true or false, got "${inline}"; ignored.`);
            }
            continue;
        }

        let value = inline;
        if (value === undefined && next !== undefined && !next.startsWith('--')) {
            value = next;
            i++;
        }

        if (value === undefined) {
            warnings.push(`${name} requires a value; ignored.`);
        } else if (!spec) {
            books.push(value);
        } else if (spec.minInt !== undefined && parseIntSetting(value, spec.minInt) === undefined) {
            warnings.push(`${name} expects a whole number of at least ${spec.minInt}, got "${value}"; ignored.`);
        } else {
            values[spec.env] = value;
        }
    }

    return { values, books, warnings };
}

/** Copy recognised env flags into `env` (overriding existing values). Returns parse warnings. */
export function applyCliArgsToEnv(args: readonly string[], env: NodeJS.ProcessEnv): string[] {
    const { values, warnings } = parseCliArgs(args);
    Object.assign(env, values);
    return warnings;
}
