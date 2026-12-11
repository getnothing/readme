<div align="center">
  <img src=".github/logo.svg" width="96" alt="getnothing readme" />
  <h1>getnothing readme</h1>
  <p><strong>One README structure for every getnothing project.</strong></p>
  <p>A template, a guide and a checker that keeps every repository's README in the same shape.</p>
  <p><a href="TEMPLATE.md">Template</a> · <a href="GUIDE.md">Guide</a> · <a href="https://github.com/getnothing">getnothing</a></p>

[![License: MIT](https://img.shields.io/badge/license-MIT-44474a)](LICENSE)
[![CI](https://github.com/getnothing/readme/actions/workflows/ci.yml/badge.svg)](https://github.com/getnothing/readme/actions/workflows/ci.yml)
[![Built by AI](https://img.shields.io/badge/built%20by-AI%20agents-8ccfe8)](#-built-by-ai)

</div>

> [!NOTE]
> Every getnothing repository follows this template. The checker runs in this repository's CI and from the monorepo.

## 📖 Table of Contents

- [✨ What it is](#-what-it-is)
- [🚀 Usage](#-usage)
- [🛠️ Build from source](#%EF%B8%8F-build-from-source)
- [📂 Project layout](#-project-layout)
- [🤖 Built by AI](#-built-by-ai)
- [🤝 Contributing](#-contributing)
- [📄 License](#-license)
- [⭐ Star History](#-star-history)

## ✨ What it is

getnothing has many repositories (ui, icons, cli, mcp, config, docs…). This repository gives their READMEs one
structure: a centered header with logo, tagline and badges, a hero capture, a status callout, then a fixed order of
emoji sections, each dropped when a project has nothing for it but never moved.

- [TEMPLATE.md](TEMPLATE.md): the skeleton with `{{placeholders}}`.
- [GUIDE.md](GUIDE.md): what goes in each section, badges, captures, anchors.
- [scripts/check-readme.ts](scripts/check-readme.ts): a checker with no dependency.

## 🚀 Usage

Copy `TEMPLATE.md` over a repository's `README.md`, fill it in following the guide, then check it:

```sh
node scripts/check-readme.ts path/to/README.md
```

```text
path/to/README.md: error: '💾 Install' is out of order: it comes after '🚀 Usage'
path/to/README.md: warning: badge points at a workflow this repo does not have: ci.yml
```

It exits 1 on any error. `--no-links` checks the structure only.

## 🛠️ Build from source

Nothing to build: the checker runs on Node 26, which strips TypeScript types natively.

```sh
git clone https://github.com/getnothing/readme.git
cd readme
npm test
```

## 📂 Project layout

```text
TEMPLATE.md                  the README skeleton
GUIDE.md                     how to fill it
scripts/check-readme.ts      the checker (CLI and checkReadme())
scripts/check-readme.test.ts its tests (node:test)
```

## 🤖 Built by AI

This repository is written by AI coding agents directed and reviewed by the getnothing maintainer. Every change goes
through tests and CI.

## 🤝 Contributing

Issues and pull requests are welcome. Commits follow [gitmoji](https://gitmoji.dev) (`✨ add the thing`), one logical
change per pull request, tests included.

## 📄 License

[MIT](LICENSE)

## ⭐ Star History

[![Star History Chart](https://api.star-history.com/svg?repos=getnothing/readme&type=Date)](https://star-history.com/#getnothing/readme&Date)
