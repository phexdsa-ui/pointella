# Names stay out of the repo

Only "Phex" may appear in our repos ([CLAUDE.md](../CLAUDE.md), Conventions). **Phex**, 2026-12-29: "you can add a tool as precommit hook which
checks the user name". `tools/names.mjs` does, the same file in all four repos; its head says how to call it.

- **What it looks for**: the real names in files (also inside pictures and models), file names, commit messages, branch names, pull requests;
  home folders that carry somebody's name; commits whose author or committer is not Phex, Claude, GitHub or a bot. The last two need no list.
- **When**: before every commit (`.githooks/`), and on GitHub for every pull request and every push to `main` or `live` (workflow **Names**), for commits
  made where the hooks are off.
- **The names are never in the repo**, because it is public. They come from, in this order:
  1. the variable `POINTELLA_NAMES`, commas between the names (a cloud environment's setting; on GitHub the repo secret `NAME_CHECK`, set in all four repos on 2026-12-29)
  2. the file `~/.config/pointella/names`, one a line.

  Without either it says so and checks only authors and home folders.
- **A find is told by its place, never by the word**: GitHub's logs are public.
- A name of five letters and more counts anywhere, a shorter one only by itself. Accents and capitals make no difference.

## In a new clone

`node tools/names.mjs setup` turns the hooks on: git does not take them along with a clone. If it says that the list is missing, a Claude session writes
the file itself: Phex's surname, nickname, the PC's user name and the part of the email address before the @, as far as it knows them from its session.
Never into a repo, a commit message or a pull request.

## When it stops a commit

Take the name out and commit again. An author: `git config user.name Phex` and `git config user.email phexdsa-ui@users.noreply.github.com`. A false find
in something that is not text: say so in the pull request and fix the rule here, do not go round it with `--no-verify`.

If a name got into a repo's history all the same, tell Phex. History is rewritten only with Phex's yes, and GitHub keeps old commits in pull requests until
its support clears them. (Done once, 2026-12-29, for the projects site.)

Tests: `node tests/names-test.mjs`, in made-up repos with made-up names.
