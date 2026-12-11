// 統計カードの SVG に IBM Plex Sans JP を埋め込み、フォント指定の先頭に加える。
// GitHub は README の SVG を外部フォントなしで表示するため、フォントのデータを SVG の中に入れる。
// 日本語を含むフォントは大きいので、SVG に出てくる文字だけに絞って（fonttools の pyftsubset）WOFF2 にする。
// 使い方: bun scripts/embed-font.ts profile/stats.svg profile/top-langs.svg
// 必要なもの: pyftsubset（pip install fonttools brotli）

import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const FAMILY = "IBM Plex Sans JP";
// 使う太さと、Google Fonts の配布ファイル名
const WEIGHTS: Record<number, string> = { 400: "Regular", 600: "SemiBold", 700: "Bold" };
const src = (name: string) =>
  `https://raw.githubusercontent.com/google/fonts/main/ofl/ibmplexsansjp/IBMPlexSansJP-${name}.ttf`;
const MARK = "data-embedded-font";

const work = mkdtempSync(join(tmpdir(), "embed-font-"));
try {
  const fonts: Record<number, string> = {};
  for (const [w, name] of Object.entries(WEIGHTS)) {
    const res = await fetch(src(name));
    if (!res.ok) throw new Error(`フォントを取得できない: ${name} (${res.status})`);
    fonts[Number(w)] = join(work, `${name}.ttf`);
    await Bun.write(fonts[Number(w)], await res.arrayBuffer());
  }

  for (const path of process.argv.slice(2)) {
    let svg = await Bun.file(path).text();
    if (svg.includes(MARK)) continue; // 埋め込み済み

    // 表示される文字（タグの外と title）だけを集める
    // 日本語は &#21521; のような数値文字参照で書かれるので、文字に戻してから集める
    const visible = svg
      .replace(/<style[\s\S]*?<\/style>/g, "")
      .replace(/<[^>]*>/g, " ")
      .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
      .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
      .replace(/&[a-z]+;/gi, " ");
    const text = [...new Set(visible)]
      .join("") + "0123456789.,%:'()-+ ";

    const faces: string[] = [];
    for (const [w, ttf] of Object.entries(fonts)) {
      const out = join(work, `${w}.woff2`);
      const proc = Bun.spawnSync(["pyftsubset", ttf, `--text=${text}`, "--flavor=woff2", `--output-file=${out}`]);
      if (proc.exitCode !== 0) throw new Error(`pyftsubset が失敗: ${proc.stderr.toString()}`);
      const b64 = Buffer.from(await Bun.file(out).arrayBuffer()).toString("base64");
      faces.push(`@font-face{font-family:'${FAMILY}';font-weight:${w};src:url(data:font/woff2;base64,${b64}) format('woff2');}`);
    }

    svg = svg.replaceAll("'Segoe UI'", `'${FAMILY}', 'Segoe UI'`);
    svg = svg.replace(/<svg\b[^>]*>/, (tag) => `${tag}<style ${MARK}="true">${faces.join("")}</style>`);
    await Bun.write(path, svg);
    console.log(`埋め込み: ${path}`);
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}
