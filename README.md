日本語 | [English](README.en.md)

# それでも、漕ぐ。 — 自転車を漕ぐペリカン

嵐の海岸道路を自転車で走るペリカンが、岬から跳び、雲海の上を朝日へ向かう64秒の短編3DCGです。
モデル、アニメーション、情景、音楽、効果音を、すべてコードで作っています。

- 映像：three.js / GLSL（1920×1080、30fps、シネスコ比率の画面）
- 音楽：Python（NumPy）で書いた譜面を、CC0のオーケストラ音源で演奏
- 効果音：雨、風、波、雷、チェーン、ベルをすべて合成

## 必要なもの

| | 用途 |
|---|---|
| Node.js 20 以上 | バンドルと描画の制御 |
| Python 3.10 以上 | 音楽と効果音 |
| ffmpeg（libx264 入り） | 書き出し |
| Google Chrome または Chromium | 描画（WebGL2） |
| フォント Noto Serif CJK JP / Noto Sans CJK JP | タイトルの文字。Debian / Ubuntu は `apt install fonts-noto-cjk` |

## 使い方

```bash
npm run setup      # 依存パッケージの導入と、足りないものの確認
npm run build      # 音楽 → 全カットの描画 → out/film.mp4
```

工程ごとに実行することもできます。

```bash
npm run audio             # audio/mix.wav（数十秒）
WORKERS=2 npm run video   # scenes/*.mp4（カットごとに1ファイル。途中で止めても続きから再開）
npm run mux               # 結合して out/film.mp4
```

GPUのない2コアの環境では、`WORKERS=2` で全カットの描画に約1時間かかりました。

Chromeの場所は `CHROME_PATH`、追加の起動オプションは `CHROME_ARGS` で指定できます。
GPUのない環境でWebGLが動かない場合は `CHROME_ARGS="--enable-unsafe-swiftshader"` を試してください。

### 一部だけ確認・修正する

```bash
node tools/snap.mjs a_ '[{"s":"leap","t":3.4}]'                        # 静止画 → out/a_0.jpg
node tools/strip.mjs '[{"id":"a","s":"crash","t":0.9,"dt":0.35,"n":8}]'  # 連続したコマ
node tools/prof.mjs hero soar                                          # 描画パスごとの所要時間
rm scenes/10_leap.mp4 && node tools/render.mjs A leap && npm run mux    # 1カットだけ描き直す
```

## カット

| # | 名前 | 秒 | 内容 |
|---|---|---|---|
| 0 | `light` | 0–4 | 雨の闇から近づくライト |
| 1 | `pedal` | 4–8 | ペダルを漕ぐ足 |
| 2 | `hero` | 8–14 | 嵐の海を背に走る |
| 3 | `face` | 14–18 | 横顔 |
| 4 | `aerial` | 18–24 | 灯台のある岬の空撮 |
| 5 | `crash` | 24–28 | 大波 |
| 6 | `eye` | 28–32 | 瞳に差す光 |
| 7 | `sprint` | 32–34.5 | 光へ向かう背中 |
| 8 | `power` | 34.5–36 | 加速する足元 |
| 9 | `charge` | 36–38.5 | 正面の立ち漕ぎ |
| 10 | `leap` | 38.5–44.5 | 岬からの跳躍 |
| 11 | `soar` | 44.5–50.5 | 雲海の上 |
| 12 | `flock` | 50.5–55.5 | 仲間との合流 |
| 13 | `finale` | 55.5–64 | 朝日とタイトル |

## 構成

```
src/film.js       カット割り、カメラ、演技、ライティング
src/pelican.js    ペリカン（羽根、翼、脚のIK、くちばし、マフラーの布計算）
src/bike.js       自転車（フレーム、スポーク、チェーン駆動）
src/env.js        空、海、道路、地形、雨、しぶき、稲妻、灯台
src/clouds.js     雲海（レイマーチングによる体積雲）
src/engine.js     影、路面の映り込み、モーションブラー、被写界深度、ブルーム、色調整
src/mat.js        共通のライティングとマテリアル
src/studio.js     モデル確認用の簡易スタジオ（tools/snap.mjs --entry studio.js）
audio/score.py    譜面と演奏
audio/samp.py     サンプラー
audio/sfx.py      効果音
audio/master.py   ミックスと音量調整
audio/chk.py      各楽器の音程チェック（audio/ の中で実行）
samples/          使用している音源と一覧
```

## 素材とライセンス

**コード**：[MIT License](LICENSE)。`samples/VSCO-2-CE/` の音源は対象外で、次のとおりCC0です。

**オーケストラ音源**：[VSCO 2: Community Edition](https://github.com/sgossner/VSCO-2-CE)（Versilian Studios / Sam Gossner、Ivy Audio / Simon Dalzell）、CC0 1.0。
再配布できるライセンスなので、この曲で使う183ファイル（約260MB）を無改変で `samples/VSCO-2-CE/` に同梱しています。原文は同じフォルダの `LICENSE` と `Readme.txt` にあります。配布元のページ：<http://vis.versilstudios.net/vsco-community.html>

譜面の音や強弱、楽器を変えると、同梱していない音が必要になることがあります。その場合は次のコマンドで、配布元から `curl` で取得します（固定したコミットから取得し、内容を照合します）。

```bash
bash scripts/fetch-samples.sh            # samples/manifest.tsv のうち未取得のすべて（約560MB）
bash scripts/fetch-samples.sh "F Horn"   # パスに文字列を含むものだけ
```

**フォント**：Noto CJK（SIL Open Font License 1.1）。同梱していません。

**ライブラリ**：three.js（MIT）、esbuild（MIT）、playwright-core（Apache-2.0）ほか。npm と pip で導入します。
