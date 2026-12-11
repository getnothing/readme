<div align="center">
  <img src=".github/logo.svg" width="96" alt="{{name}}" />
  <h1>{{name}}</h1>
  <p><strong>{{tagline}}</strong></p>
  <p>{{description}}</p>
  <p><a href="{{site}}">Website</a> · <a href="{{site}}">Docs</a> · <a href="CHANGELOG.md">Changelog</a></p>

[![Release](https://img.shields.io/github/v/release/getnothing/{{repo}}?color=0e5a85)](https://github.com/getnothing/{{repo}}/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-44474a)](LICENSE)
[![CI](https://github.com/getnothing/{{repo}}/actions/workflows/ci.yml/badge.svg)](https://github.com/getnothing/{{repo}}/actions/workflows/ci.yml)
[![Built by AI](https://img.shields.io/badge/built%20by-AI%20agents-8ccfe8)](#-built-by-ai)

</div>

<p align="center"><img src=".github/assets/hero.webp" width="860" alt="{{hero alt text: what the capture shows}}" /></p>

> [!NOTE]
> {{status: what works today, what does not yet, where releases are}}

## 📖 Table of Contents

- [✨ What it is](#-what-it-is)
- [🖼️ A look inside](#%EF%B8%8F-a-look-inside)
- [⚙️ How it works](#%EF%B8%8F-how-it-works)
- [💾 Install](#-install)
- [🚀 Usage](#-usage)
- [🛠️ Build from source](#%EF%B8%8F-build-from-source)
- [📂 Project layout](#-project-layout)
- [🤖 Built by AI](#-built-by-ai)
- [🤝 Contributing](#-contributing)
- [📄 License](#-license)
- [⭐ Star History](#-star-history)

## ✨ What it is

{{Two or three short paragraphs: what the project is, who it is for, what makes it different. A table if the project
has a matrix to show (supported platforms, styles, commands).}}

## 🖼️ A look inside

<table>
  <tr>
    <td width="50%"><img src=".github/assets/look-1.webp" alt="{{alt}}" /><br /><sub><b>{{Name}}</b>: {{one line}}.</sub></td>
    <td width="50%"><img src=".github/assets/look-2.webp" alt="{{alt}}" /><br /><sub><b>{{Name}}</b>: {{one line}}.</sub></td>
  </tr>
</table>

## ⚙️ How it works

{{The architecture in a few paragraphs or a short diagram: the moving parts and how they talk to each other.}}

## 💾 Install

```sh
pnpm add @getnothing/{{package}}
```

## 🚀 Usage

```tsx
{{The smallest example that does something real.}}
```

## 🛠️ Build from source

This repository is a submodule of [getnothing/monorepo](https://github.com/getnothing/monorepo); work from the monorepo
root (Node 26, pnpm 12).

```sh
git clone --recurse-submodules https://github.com/getnothing/monorepo.git
cd monorepo
pnpm install
pnpm --filter @getnothing/{{package}} build
pnpm --filter @getnothing/{{package}} test
```

## 📂 Project layout

```text
{{tree of the top-level folders, one comment per line}}
```

## 🤖 Built by AI

{{project}} is written by AI coding agents (Claude Code and Codex) directed and reviewed by its maintainer. Every change
goes through a pull request, tests and CI; the agents' working rules are in [AGENTS.md](AGENTS.md).

## 🤝 Contributing

Issues and pull requests are welcome. Read [AGENTS.md](AGENTS.md) first: commits follow
[gitmoji](https://gitmoji.dev) (`✨ add the thing`), one logical change per pull request, tests included.

## 📄 License

[MIT](LICENSE)

## ⭐ Star History

[![Star History Chart](https://api.star-history.com/svg?repos=getnothing/{{repo}}&type=Date)](https://star-history.com/#getnothing/{{repo}}&Date)
