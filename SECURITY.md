# Security policy

## Supported versions

Security fixes go into the latest release only. Before you report, update the plugin with `claude plugin update dojo@d2a8k3u-construct` and check that the problem is still there.

## Report a vulnerability

Report it privately through the [vulnerability reporting form](https://github.com/d2a8k3u/dojo/security/advisories/new) on GitHub. Only you and the maintainers see the report. Do not open a public issue, pull request or discussion about it.

Report anything that breaks what the plugin promises about your code and your systems:

- A command or an agent changes your project without your yes, beyond a file you asked it to save, a spike prototype in `.agent-docs/worktrees/` and the fixes you picked in a session review.
- The prototyper writes outside the folder its brief names, or installs a dependency the approved spike plan does not list.
- An agent runs an attack, or a command with side effects, against a live system or production data.
- The session digest prints a secret or a credential from a transcript.
- The lessons store writes anywhere other than the store file it was given.

Include the plugin version, the Claude Code version, the Node version, the OS and the smallest steps that show the problem. Use made-up data, never real secrets or personal data.
