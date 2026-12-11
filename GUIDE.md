# Writing a getnothing README

Every getnothing repository has the same README structure, so a reader who knows one knows them all. Start from
[TEMPLATE.md](TEMPLATE.md), replace every `{{placeholder}}`, then run the checker.

## The rules

1. **Sections are dropped, never reordered.** A project with nothing to say under `⚙️ How it works` drops it (and its
   table of contents line). It never moves `💾 Install` after `🚀 Usage`.
2. **Project-specific sections go in one slot**: right after `🚀 Usage` (or where it would be) and before
   `🛠️ Build from source`. Examples: `🎨 Themes` in ui, `📟 Commands` in cli, `🗂️ Projects` in the monorepo. Give
   them an emoji too.
3. **The table of contents lists every h2 except itself**, in order, and nothing else.
4. **Everything in English**, short sentences, no marketing superlatives. Say what the project does and how.
5. **No private data**: no email, no personal paths, no tokens, nothing from other projects.

## Section by section

| Section              | What goes there                                                                                         |
| -------------------- | ------------------------------------------------------------------------------------------------------- |
| Header               | Logo (`.github/logo.svg`), name, bold tagline, one-line description, Website · Docs · Changelog, badges |
| Hero capture         | `.github/assets/hero.webp`, 1600×1000, the docs site home or the product in use; real alt text           |
| Status callout       | `> [!NOTE]` (or `[!WARNING]` for early development): what works, what does not, where releases are      |
| ✨ What it is         | What, for whom, why it is different. A table for a matrix (platforms, styles, commands)                 |
| 🖼️ A look inside      | Screenshot table, two columns, a bold name and one line under each                                     |
| ⚙️ How it works       | Architecture: parts and how they talk. A short diagram if it helps                                      |
| 💾 Install            | The install command(s)                                                                                  |
| 🚀 Usage              | The smallest example that does something real                                                           |
| 🛠️ Build from source  | Clone the monorepo, build and test this project                                                         |
| 📂 Project layout     | A tree of the top-level folders, one comment each                                                       |
| 🤖 Built by AI        | Who writes the code (agents) and who reviews it (the maintainer); link to `AGENTS.md`                    |
| 🤝 Contributing       | Gitmoji commits, one change per pull request, tests                                                     |
| 📄 License            | Link to `LICENSE`                                                                                       |
| ⭐ Star History       | The star-history.com chart                                                                              |

## Badges

Release, license, CI and "built by AI", in that order. Drop a badge whose target does not exist: no CI badge for a
repository without `.github/workflows/ci.yml`, no release badge before the first release. The checker warns about
workflow badges pointing at missing files.

## Captures

Light and dark pairs where the product has both, 1600×1000 for the hero, WebP, under 300 KB each, stored in
`.github/assets/`. Use the project's docs site (`getnothing.github.io/<repo>/`) or Storybook for UI projects.

## Anchors

GitHub keeps the invisible U+FE0F of emoji like `🖼️`, `⚙️` and `🛠️` in heading anchors. Write those table of
contents links percent-encoded: `#%EF%B8%8F-a-look-inside`. Emoji without it (`✨`, `🚀`) give `#-what-it-is`.

## Checking

From the monorepo root, where this repository is the `tools/readme` submodule:

```sh
node tools/readme/scripts/check-readme.ts packages/ui/README.md
```

It checks the header, the section order, the table of contents, relative links and workflow badges, and exits 1 on any
error. `--no-links` skips the link checks (used for the template itself).
