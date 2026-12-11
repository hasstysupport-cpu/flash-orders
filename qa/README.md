# QA results — Flash orders

Running sheet for the four-day plan from the research side (51 cases, 38 of them
launch blockers). One row per case, same ids as the plan, so a case can be
matched between the two files.

## Columns

| Column | Meaning |
|---|---|
| `case` | the id in the plan (C-01, D-03, V-02, A-04, P-01, N-05, R-01) |
| `day` | which day of the plan the case belongs to |
| `role` | who the case is about |
| `scenario` | the case title, shortened |
| `blocker` | yes / no, copied from the plan |
| `status` | `نجح`, `فشل`, `محجوب`, or `لم تُجرَّب` |
| `evidence` | what was actually run, and where the proof is |
| `note` | why it failed, or what is blocking it |

## The rule I am applying

A case is `نجح` only when the expected result happened in full, on the device,
and I have the screen or the row in the database to show it. Code that looks
right is `لم تُجرَّب`, never `نجح`. A case whose expected result depends on a
rule he has not decided is `محجوب`, not invented.

## Status right now

Nothing has been marked `نجح` on a device yet beyond login and browsing the
home screen. The sheet says which cases have a real failure behind them today
(`فشل` with the observation), which are blocked on his decision (`محجوب`), and
which simply have not been run.

`R-01` is the retest sweep and stays `محجوب` until the days before it close.
