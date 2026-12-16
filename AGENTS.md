# Agent Instructions

## Preserve original code and comments

When refactoring, moving, or splitting existing code, default to copy/paste fidelity. The goal is a minimal diff that is easy to audit against the original.

- **Do not rewrite, reword, or delete existing comments.** Preserve them verbatim, including typos, informal language, and stale notes (e.g. `// YOU HAVE TO HAVE TO put this part INSIDE...`, `//console.log(encoding);`).
- **Do not remove commented-out code** or dead/unused helpers, state, imports, or handlers that were already there. Leave them where they are (e.g. the commented-out Subscription block in `src/components/Blog/Blog.js`).
- **Do not clean up code style** while moving it: keep original variable names, `var`/`let`, quote styles, formatting, `class` attributes, `console.log` calls, and existing behavior (including explicit reloads) unless the task requires otherwise.
- **Copy code first; change only what the task requires.** When a move cannot be verbatim (e.g. a value now comes from route params, or a function is used in a new file), make the smallest possible edit and leave surrounding lines untouched.
- **Do not "improve" behavior in passing** (e.g. adding auth listeners, changing state shapes, replacing `window.location.reload()`, changing comment rendering). If a change is necessary for the feature to work at all, keep it minimal and list every deviation from the original in your final response.
- **Security vulnerabilities are the only automatic exception.** If existing code is insecure, fix it, and explicitly call out what changed and why.

## Refactoring checklist

1. Before editing, inspect the original file with `git show HEAD:<path>` or `git diff` to know exactly what is being moved.
2. Move code in contiguous blocks, preserving comments and spacing.
3. If a shared function must be duplicated due to a file split, duplicate it verbatim rather than rewriting it.
4. In the final response, separate what was moved verbatim from what was necessarily modified, and list all comment/code-style changes.
