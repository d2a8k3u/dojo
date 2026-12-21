# Saving

Records, shortlists, spike plans and reviews live in the conversation until the user asks to save one. Then:

- Use the path the user names.
- Without one, inside a repository, use `.agent-docs/{slug}/{file}`. The slug is the subject in a few lowercase words joined by hyphens; the file name is the one the skill gives.
- A file that belongs to an earlier one goes next to it: a review next to its decision record, a spike file next to the record or shortlist it serves.
- Outside a repository, ask for a path.
- If the file exists, ask before replacing it. A spike file is the one exception: its verdict is appended below the plan it was saved with.
