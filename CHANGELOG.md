# Changelog

このプロジェクトの利用者に見える変更を記録します。
形式は Keep a Changelog（https://keepachangelog.com/ja/1.1.0/）に、版番号は Semantic Versioning（https://semver.org/lang/ja/）に従います。

## [Unreleased]

### Added

- プロフィール README とバナー画像を追加。
- 統計カード・言語カードを毎日自動生成して README に表示。
- `scripts/pins.ts` の `REPOS` に並べたリポジトリ（最大6件）の pin カードを Projects 欄に表示。GitHub 標準の固定には追従しない。
- pin カードの見出しに、共通のリポジトリ記号の代わりに各アプリのアイコンを表示。
- カードに IBM Plex Sans JP を埋め込み、日本語を正しく表示。

### Fixed

- 数値文字参照で書かれた日本語がフォントの埋め込み対象から漏れていた問題を修正。
- pin カードで Edictora の暗い色のアイコンが背景に溶けて見えにくい問題を、明るい下地を敷いて修正。
