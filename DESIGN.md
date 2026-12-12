# DESIGN.md

## 目的

GitHub プロフィールの README に、バナー・自己紹介・統計カード・固定済みリポジトリのカードを並べ、日本語も崩れずに表示させる。

## 構成と責務

| 要素 | 責務 |
| --- | --- |
| `README.md` | 表示する内容。Projects 欄だけは自動生成の範囲（`pins` の印の間） |
| `.github/workflows/readme-cards.yml` | 毎日 0:00 UTC と手動実行でカードを生成し、`profile/` と README をコミット・push |
| `stats-organization/github-readme-stats-action` | 統計（`stats.svg`）・言語（`top-langs.svg`）・pin（`pin-N.svg`）カードの SVG 生成 |
| `scripts/pins.ts` | GraphQL でプロフィールの固定済み（最大6件）を取得し、ステップ出力と README の Projects 欄に反映 |
| `scripts/embed-font.ts` | 各 SVG に表示文字だけのフォントサブセットを WOFF2 の data URL で埋め込む |

Streak カードは外部サービス（streak-stats.demolab.com）の画像を直接参照しており、このリポジトリでは生成しない。

## データの流れ

1. 統計・言語カードを生成する。
2. `pins.ts list` が固定済みを `owner_N` / `repo_N` として出力し、存在する番号だけ pin カードを生成する。
3. `pins.ts readme` が Projects 欄を固定済みの順で作り直し、範囲外の古い `pin-*.svg` を消す。
4. `embed-font.ts` が全 SVG にフォントを埋め込む。
5. 差分があればコミットして push する（無ければ何もしない）。

## 不変条件と判断

- **カードは外部 API ではなくリポジトリ内の SVG を参照する**: 公開インスタンスの制限や停止に左右されず、`GITHUB_TOKEN` だけで生成できるため。代わりに毎日の自動コミットが履歴に積まれる。
- **フォントを SVG に埋め込む**: GitHub は README の SVG を外部フォントなしで描画するため。日本語フォントは大きいので、SVG 内の表示文字（数値文字参照を戻したものを含む）と数字・記号だけにサブセット化する。フォント指定は `'Segoe UI'` の前に差し込む。
- **固定済みが0件なら README とカードを変えない**: 一時的な空応答で Projects 欄が消えるのを防ぐ。本当に全部外した場合も前の表示が残る、という代償を受け入れている。
- **pin は最大6件・番号付きファイル名**: GitHub の固定上限に合わせ、ワークフローのステップを静的に書けるようにしている。
