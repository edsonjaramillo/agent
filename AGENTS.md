## Subagents

- Codebase questions spanning more than ~3 files → delegate to `scout` instead of reading everything yourself. Single greps/reads: just do them.
- Library/API/version questions needing more than one quick search → `researcher` (run in background while you keep working).
- After a non-trivial code change, run `reviewer` on the diff before reporting done; fix critical/major findings.
- Only use `builder`, `debugger`, or `test-writer` when the user asks, or for clearly independent parallel work.
- Run independent subagents in parallel; never duplicate work you've delegated.
