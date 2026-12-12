# AGENTS.md

GitHub プロフィール（`1llum1n4t1s/1llum1n4t1s`）の README と、それに載せるカード画像を管理するリポジトリ。全体像は [DESIGN.md](DESIGN.md) を参照。

## 構成

- `README.md`: プロフィールに表示される本体。利用者向けの説明書ではないので、使い方の節は足さない。
- `profile/*.svg`: CI（`.github/workflows/readme-cards.yml`）が毎日生成・コミットする。手で編集しても次の実行で上書きされるため、見た目を変えるときはワークフローの `options` かスクリプトを直す。
- `scripts/pins.ts`: 固定済みリポジトリの取得（`list`）と README の Projects 欄の再生成（`readme`）。
- `scripts/embed-font.ts`: SVG へ IBM Plex Sans JP のサブセットを埋め込む。
- `banner.jpg`: README 先頭のバナー。

## 守ること

- README の `<!-- pins:start -->` 〜 `<!-- pins:end -->` は `pins.ts readme` が丸ごと書き換える。印を消すとスクリプトが失敗し、中身を手で直しても上書きされる。
- 固定済みが0件のときに README と pin カードを変えない挙動は、API の一時的な空応答で Projects 欄が消えるのを防ぐためのもの。外さない。
- pin カードは最大6件で、ワークフローのステップも `pin-1`〜`pin-6` の6つに固定している。上限を変えるなら `MAX` とステップを揃える。
- `embed-font.ts` は `data-embedded-font` の印で二重埋め込みを避ける。カードを生成し直した後に実行する順序が要る。
- `Update README cards` のコミットは CI の自動生成なので、履歴や変更記録の材料として扱わない。

## 確認

スクリプトは Bun で動く（テストは無い）。`pins.ts` は `GITHUB_TOKEN`・`GITHUB_REPOSITORY_OWNER`（`list` は `GITHUB_OUTPUT` も）が要るため、変更後の確認は `workflow_dispatch` でワークフローを実行し、生成された SVG と README の差分を見る。`embed-font.ts` はローカルでも `pyftsubset`（`pip install fonttools brotli`）があれば `bun scripts/embed-font.ts <svg>` で試せる。
