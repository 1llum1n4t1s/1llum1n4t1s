# Changelog

このプロジェクトの利用者に見える変更を記録します。
形式は Keep a Changelog（https://keepachangelog.com/ja/1.1.0/）に、版番号は Semantic Versioning（https://semver.org/lang/ja/）に従います。

## [Unreleased]

### Added

- プロフィール README とバナー画像を追加。
- 統計カード・言語カードを毎日自動生成して README に表示。
- プロフィールの固定済みリポジトリ（最大6件）の pin カードを Projects 欄に表示し、固定の変更に自動で追従。
- カードに IBM Plex Sans JP を埋め込み、日本語を正しく表示。

### Fixed

- 数値文字参照で書かれた日本語がフォントの埋め込み対象から漏れていた問題を修正。
- 固定済みが一時的に0件と返ったときに pin カードと Projects 欄が消える問題を修正。
