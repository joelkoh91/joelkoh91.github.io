---
title: "The Serpent's Library"
module: "Scripting Basics"
published: true
---

**Quest in one line:** I went from Python basics to tested, file-driven programs, practising the habits that keep scripts correct: validate inputs, guard indexes and test the output.

## What the module covered

- Conditions, loops, functions, strings, lists, tuples and dictionaries
- Files, modules, regular expressions, comprehensions, exceptions, generators and OOP
- Projects: Exploding Spaceships, Project AlphaGate, Logpuzzle and Snake

## What I built

- **Catalogue tools** over nested dictionaries: price lookup, filtering under a price and running totals, checking membership before indexing.
- **Sequence puzzles:** a sortedness check, type-aware summing across numbers, strings and lists, digit de-duplication with sets, a manual zipper, interlocking-word finders using stride slices, and reversed-pair matching that uses each word only once.
- **File processing:** uppercase a text file, list students with more than six quiz scores, and write each student's average to a new file, keeping calculation separate from output.

## How I tested it

`assert`-based tests for every function, including blank lines in input files, uneven sequence lengths, and a check that the output file really exists on disk.

## What went wrong, and how I fixed it

- **Out-of-range indexes** when comparing neighbours: looping to `len(lst) - 1`, and capping two-sequence loops with `min(...)`, fixed it.
- **Slow repeated scans** through word lists: converting them to a `set` made lookups instant.
- **Regex versus `split()`** for parsing: I compared both and kept the simpler `split()` for whitespace-separated data.

## What I would do in production

Use `pytest` with fixtures instead of bare asserts, add type hints, and use `with` blocks for every file so handles always close.
