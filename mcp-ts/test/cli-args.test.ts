import * as fs from 'node:fs';
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';

import { applyCliArgsToEnv, CLI_ENV_FLAGS, parseCliArgs } from '../src/cli-args';

describe('parseCliArgs — value flags', () => {
    it('accepts both "--flag value" and "--flag=value"', () => {
        const { values, warnings } = parseCliArgs([
            '--ollama-url', 'http://localhost:11434',
            String.raw`--mcp-location=C:\tools\bindery=latest`,
        ]);

        expect(values).toEqual({
            BINDERY_OLLAMA_URL: 'http://localhost:11434',
            BINDERY_MCP_LOCATION: String.raw`C:\tools\bindery=latest`,
        });
        expect(warnings).toEqual([]);
    });

    it('uses the last occurrence when a flag is repeated', () => {
        const { values } = parseCliArgs(['--default-topk', '5', '--default-topk=20']);
        expect(values['BINDERY_DEFAULT_TOPK']).toBe('20');
    });

    it('warns and skips a value flag with no value, without swallowing the next flag', () => {
        const { values, warnings } = parseCliArgs([
            '--ollama-url', '--default-search-mode', 'lexical', '--ollama-model',
        ]);

        expect(values).toEqual({ BINDERY_DEFAULT_SEARCH_MODE: 'lexical' });
        expect(warnings).toEqual([
            '--ollama-url requires a value; ignored.',
            '--ollama-model requires a value; ignored.',
        ]);
    });
});

describe('parseCliArgs — boolean flags', () => {
    it('treats a bare boolean flag as true and leaves the following token alone', () => {
        const { values } = parseCliArgs(['--enable-semantic-index', '--ollama-url', 'http://x']);
        expect(values['BINDERY_ENABLE_SEMANTIC_INDEX']).toBe('true');
        expect(values['BINDERY_OLLAMA_URL']).toBe('http://x');
    });

    it('consumes an explicit true/false literal in either form', () => {
        const { values } = parseCliArgs(['--enable-semantic-index', 'false', '--disable-update-cache=yes']);
        expect(values['BINDERY_ENABLE_SEMANTIC_INDEX']).toBe('false');
        expect(values['BINDERY_DISABLE_UPDATE_CACHE']).toBe('yes');
    });

    it('rejects a non-boolean inline value', () => {
        const { values, warnings } = parseCliArgs(['--enable-semantic-index=maybe']);
        expect(values).toEqual({});
        expect(warnings).toEqual(['--enable-semantic-index expects true or false, got "maybe"; ignored.']);
    });
});

describe('parseCliArgs — whole-number flags', () => {
    it('accepts whole numbers at or above the minimum', () => {
        const { values, warnings } = parseCliArgs(['--default-topk', '5', '--ollama-retries=0']);
        expect(values).toEqual({ BINDERY_DEFAULT_TOPK: '5', BINDERY_OLLAMA_RETRIES: '0' });
        expect(warnings).toEqual([]);
    });

    it('rejects non-numbers, fractions and values below the minimum', () => {
        const { values, warnings } = parseCliArgs([
            '--default-topk', 'ten', '--max-response-bytes=0', '--ollama-concurrency', '-2', '--snippet-max-chars=1.5',
        ]);
        expect(values).toEqual({});
        expect(warnings).toEqual([
            '--default-topk expects a whole number of at least 1, got "ten"; ignored.',
            '--max-response-bytes expects a whole number of at least 1, got "0"; ignored.',
            '--ollama-concurrency expects a whole number of at least 1, got "-2"; ignored.',
            '--snippet-max-chars expects a whole number of at least 1, got "1.5"; ignored.',
        ]);
    });
});

describe('parseCliArgs — --book', () => {
    it('collects repeated --book values in order, separately from env values', () => {
        const { values, books, warnings } = parseCliArgs(['--book', 'A=/a', '--book=B=/b;c', '--books', 'C=/c;D=/d']);
        expect(books).toEqual(['A=/a', 'B=/b;c']);
        expect(values).toEqual({ BINDERY_BOOKS: 'C=/c;D=/d' });
        expect(warnings).toEqual([]);
    });

    it('warns about --book without a value instead of swallowing the next flag', () => {
        const { values, books, warnings } = parseCliArgs(['--book', '--ollama-url', 'http://x', '--book']);
        expect(books).toEqual([]);
        expect(values).toEqual({ BINDERY_OLLAMA_URL: 'http://x' });
        expect(warnings).toEqual(['--book requires a value; ignored.', '--book requires a value; ignored.']);
    });
});

describe('parseCliArgs — other args', () => {
    it('warns about unknown flags and ignores positional tokens', () => {
        const { values, warnings } = parseCliArgs(['stray', '--ollama_url', 'http://x', '--verbose']);
        expect(values).toEqual({});
        expect(warnings).toEqual(['Unknown flag --ollama_url ignored.', 'Unknown flag --verbose ignored.']);
    });

    it('stops parsing at a bare "--"', () => {
        const { values, warnings } = parseCliArgs(['--default-topk', '3', '--', '--default-topk', '9', '--bogus']);
        expect(values).toEqual({ BINDERY_DEFAULT_TOPK: '3' });
        expect(warnings).toEqual([]);
    });
});

describe('applyCliArgsToEnv', () => {
    it('overrides existing env values and leaves unrelated keys untouched', () => {
        const env: NodeJS.ProcessEnv = { BINDERY_OLLAMA_URL: 'http://env', BINDERY_OLLAMA_MODEL: 'env-model' };
        const warnings = applyCliArgsToEnv(['--ollama-url=http://cli', '--nope'], env);

        expect(env).toEqual({ BINDERY_OLLAMA_URL: 'http://cli', BINDERY_OLLAMA_MODEL: 'env-model' });
        expect(warnings).toEqual(['Unknown flag --nope ignored.']);
    });
});

describe('CLI_ENV_FLAGS coverage', () => {
    it('has a flag for every BINDERY_* env var read by the server', () => {
        const srcDir = path.resolve(__dirname, '..', 'src');
        const envNames = new Set<string>();
        for (const file of fs.readdirSync(srcDir).filter(f => f.endsWith('.ts'))) {
            const source = fs.readFileSync(path.join(srcDir, file), 'utf-8');
            for (const m of source.matchAll(/process\.env(?:\[['"](BINDERY_[A-Z_]+)['"]\]|\.(BINDERY_[A-Z_]+))/g)) {
                envNames.add(m[1] ?? m[2]);
            }
        }

        expect(envNames.size).toBeGreaterThan(10);
        const mapped = new Set(CLI_ENV_FLAGS.map(f => f.env));
        expect([...envNames].filter(name => !mapped.has(name))).toEqual([]);
    });

    it('uses unique flag names and env names', () => {
        expect(new Set(CLI_ENV_FLAGS.map(f => f.flag)).size).toBe(CLI_ENV_FLAGS.length);
        expect(new Set(CLI_ENV_FLAGS.map(f => f.env)).size).toBe(CLI_ENV_FLAGS.length);
    });
});
