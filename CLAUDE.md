# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

リポジトリの目的・構成・守ることは AGENTS.md、設計判断と不変条件は DESIGN.md が正本。ここには重ねて書かない。

@AGENTS.md

## コマンド

ビルド・lint・テストは無い（`package.json` も無く、スクリプトは Bun の組み込み API だけを使う）。

カードと Projects 欄の生成し直し（push 済みの内容が対象）:

```powershell
gh workflow run readme-cards.yml
```

`pins.ts` のローカル実行（`list` は `GITHUB_OUTPUT` に指定したファイルへ追記する）:

```powershell
$env:GITHUB_REPOSITORY_OWNER = "1llum1n4t1s"; $env:GITHUB_OUTPUT = "$env:TEMP\pins-output.txt"; bun scripts/pins.ts list
```

`embed-font.ts` のローカル実行（フォントをネットワークから取得し、指定した SVG を直接書き換える。コミット済みの `profile/*.svg` は埋め込み済みで飛ばされるため、試すには埋め込み前の SVG を渡す）:

```powershell
bun scripts/embed-font.ts <svg>
```

## 作業時の注意

- ワークフローは毎日 0:00 UTC と手動実行だけで動く。`main` へ push しただけではカードも README も変わらない。
- CI が `main` へ直接コミットするため、編集や push の前に `git pull --ff-only` する。
- `pins.ts readme` をローカルで実行すると、README のリンクだけが新しくなり、`profile/pin-N.svg` は古いリポジトリのまま残る。掲載の変更は `REPOS` だけを編集して、生成はワークフローに任せる。