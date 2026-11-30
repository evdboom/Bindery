/**
 * Side-effect module: applies CLI flag equivalents of BINDERY_* env vars to process.env.
 * Must be the first import in index.ts so registry.ts (which builds the book list at load
 * time) and the tools see the flag values.
 */

import { applyCliArgsToEnv } from './cli-args.js';

for (const warning of applyCliArgsToEnv(process.argv.slice(2), process.env)) {
    process.stderr.write(`[bindery] ${warning}\n`);
}
