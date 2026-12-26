---
name: no-comment
description: Work from code, not from comments. Two modes, picked from the request. Reading mode, for testing, debugging, reviewing or explaining code, traces what the functions really do and ignores what comments claim. Writing mode, for creating or changing code, adds no comments and makes names, types and tests carry the meaning. Use for any task in this repo that tests, reviews, writes or edits code, or when the user says "no comment" or "no comments".
---

# No comment

A comment says what someone meant. The code says what happens. Work from the code.

## Pick the mode

| The request                                 | Mode                  |
| ------------------------------------------- | --------------------- |
| Test, check, debug, review or explain       | Reading               |
| Create, add, change or refactor             | Writing               |
| Fix a bug, or anything else that needs both | Reading, then writing |

What the user says about comments in the request wins over this skill.

## Reading mode

1. Start at the function itself. Follow its inputs, branches, return values, side effects and callers.
2. Do not use a comment as evidence. "The comment says it retries" proves nothing: find the retry.
3. Test what the code does. Take the cases from its branches and types: empty, missing, at the limit, out of order, failed. Run them.
4. Report what you saw, with `file:line` of the code and the result of the run.
5. A comment that contradicts the code is a finding of its own. Say which of the two is wrong if you can tell, and ask if you cannot.

## Writing mode

Write no comments: no `//`, no `/* */`, no JSDoc, no section banners, no commented-out code, no TODOs.

Put the meaning where it cannot go out of date:

| Instead of a comment about | Do this |
| --- | --- |
| what a block does | Move it to a function named after that |
| what a number means | Give it a named constant with its unit: `RETRY_MS` |
| which values are allowed | Make it a type |
| an edge case | Write a test with the case in its name |
| why it is done this way | Put it in the commit message or the PR description |
| a decision that spans files | Put it in `ARCHITECTURE.md` |

If a reason would be lost and none of these can hold it, tell the user in your answer. Do not slip in a comment.

### Comments that are already there

- Leave them alone in code you do not change.
- If your change makes one untrue, delete it.
- Remove the rest only when the user asks for that.

### Not comments

Keep what a tool or a licence reads: `@ts-expect-error`, `#!` lines, licence headers, generated files. This skill is no reason to add a lint or type suppression.

## Before you finish

Look at the lines your diff adds. In writing mode, none of them is a comment.
