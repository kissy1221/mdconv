# CLAUDE.md
- 仕様の単一真実は docs/SPEC.md。矛盾する実装判断が必要になったら
  実装せず、SPEC.md の改訂案を提示して停止すること
- 記法変換の正誤判定は packages/converter/src/mapping.ts のデータに従う
  （docs/syntax-mapping.md はその生成物であり、直接編集しない）。
  データにない挙動は推測せず、警告パススルー(SPEC 2.4)に倒すこと
- 実機でしか確かめられない挙動を推測で埋めないこと。mapping データの
  verified: false は人間の実機検証でしか true にできない(SPEC 11.2)
- SPEC.md 3.1「不採用リスト」の技術・手法を提案しないこと
- パッケージ構成・API型・状態設計は SPEC.md 2章から変更しないこと