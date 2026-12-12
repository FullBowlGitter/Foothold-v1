# Lessons Learned

Read this file before changing the repository, but apply only lessons relevant to the task.

- Verify assumptions against the current code and narrowest source-of-truth documentation before editing; avoid preserving stale conventions merely because they worked before.
- Make the smallest complete change that preserves existing behaviour, then validate the changed boundary before running broader checks.
- Treat integration and migration paths as part of the feature: existing data, missing values, failure states, and cleanup should remain safe.
- When a recurring problem can be prevented by an existing check, test, schema, or instruction, improve that guard instead of relying on a one-off reminder.

## Maintaining This File

- Add a lesson only for a demonstrated insight that is likely to improve future decisions across more than one task.
- State the action to take, not a task history, incident report, named bug, or implementation-specific workaround.
- Merge duplicates and remove lessons that have become obsolete or are better enforced by a canonical document, check, or test; keep the active list to at most eight one-sentence items.
