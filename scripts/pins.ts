// 下の REPOS（最大6件）に合わせて、pin カードの生成、アプリアイコンの差し込み、README の Projects 欄を作る。
// 使い方:
//   bun scripts/pins.ts list    … REPOS を GITHUB_OUTPUT に owner_N / repo_N（N は 1〜6）として書く
//   bun scripts/pins.ts icons   … profile/pin-N.svg の見出しのアイコンを、各リポジトリのアプリアイコンに差し替える
//   bun scripts/pins.ts readme  … README の <!-- pins:start --> 〜 <!-- pins:end --> を作り直し、使わない pin カードを消す
// 必要な環境変数: GITHUB_REPOSITORY_OWNER（list と readme の両方）

import { appendFileSync, readdirSync, rmSync } from "node:fs";

const MAX = 6;
const login = process.env.GITHUB_REPOSITORY_OWNER;
if (!login) throw new Error("GITHUB_REPOSITORY_OWNER が必要");

type Pin = { owner: string; name: string; url: string; icon: string; plate?: boolean };

// README に載せるリポジトリ（最大6件、"owner/name" か "name"）と、そのリポジトリ内のアイコン。GitHub 標準の固定は使わない。
// アイコンは PNG か、PNG を埋め込んだ SVG。plate は暗い色のアイコンの後ろに明るい下地を敷く。
const REPOS = [
  { repo: "Kiriha", icon: "src/Kiriha/icon/app_icon.png" },
  { repo: "WebRestrictionRemoval", icon: "icons/icon.svg" },
  { repo: "Skilvella", icon: "static/icons/icon-128.png" },
  { repo: "Edictora", icon: "icon/app_icon.png", plate: true },
  { repo: "Scriptura", icon: "assets/icons/icon-128.png" },
  { repo: "KuzuKey", icon: "frontend/src-tauri/icons/128x128.png" },
];

function pinned(): Pin[] {
  return REPOS.slice(0, MAX).map(({ repo, icon, plate }) => {
    const [owner, name] = repo.includes("/") ? repo.split("/") : [login!, repo];
    return { owner, name, url: `https://github.com/${owner}/${name}`, icon, plate };
  });
}

// アイコンを取得し、64px の PNG にして data URL で返す
async function iconData(p: Pin): Promise<string> {
  const url = `https://raw.githubusercontent.com/${p.owner}/${p.name}/HEAD/${p.icon}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`アイコンを取得できない: ${url} (${res.status})`);
  let bytes = Buffer.from(await res.arrayBuffer());
  if (p.icon.endsWith(".svg")) {
    const png = bytes.toString().match(/data:image\/png;base64,([A-Za-z0-9+/=\s]+)/);
    if (!png) throw new Error(`SVG に PNG が埋め込まれていない: ${url}`);
    bytes = Buffer.from(png[1], "base64");
  }
  const small = await new Bun.Image(bytes).resize(64, 64).png().bytes();
  return `data:image/png;base64,${Buffer.from(small).toString("base64")}`;
}

const pins = pinned();
const mode = process.argv[2];

if (mode === "list") {
  const out = process.env.GITHUB_OUTPUT;
  if (!out) throw new Error("GITHUB_OUTPUT が無い");
  pins.forEach((p, i) => appendFileSync(out, `owner_${i + 1}=${p.owner}\nrepo_${i + 1}=${p.name}\n`));
  console.log(pins.map((p) => `${p.owner}/${p.name}`).join("\n"));
} else if (mode === "icons") {
  for (const [i, p] of pins.entries()) {
    const path = `profile/pin-${i + 1}.svg`;
    const svg = await Bun.file(path).text();
    // 見出しのリポジトリ記号を差し替え、大きくなった分だけリポジトリ名を右へずらす
    const mark = /<svg\s+class="icon"[\s\S]*?<\/svg>([\s\S]*?)translate\(25, 0\)/;
    if (!mark.test(svg)) throw new Error(`差し替える場所が無い: ${path}`);
    const plate = p.plate ? `<rect x="0" y="-18" width="24" height="24" rx="5" fill="#e6edf3"/>` : "";
    const image = `${plate}<image href="${await iconData(p)}" x="0" y="-18" width="24" height="24"/>`;
    await Bun.write(path, svg.replace(mark, (_, between) => `${image}${between}translate(32, 0)`));
    console.log(`アイコン: ${path} ${p.name}`);
  }
} else if (mode === "readme") {
  const cells = pins.map(
    (p, i) => `  <a href="${p.url}"><img src="./profile/pin-${i + 1}.svg" alt="${p.name}" width="49%"></a>`,
  );
  const block = `<!-- pins:start -->\n<p align="center">\n${cells.join("\n")}\n</p>\n<!-- pins:end -->`;
  const readme = await Bun.file("README.md").text();
  if (!/<!-- pins:start -->[\s\S]*<!-- pins:end -->/.test(readme)) throw new Error("README に pins の印が無い");
  await Bun.write("README.md", readme.replace(/<!-- pins:start -->[\s\S]*<!-- pins:end -->/, block));
  // 固定が減ったときに残る古いカード（pin-<番号>.svg 以外の旧形式も）を消す
  for (const f of readdirSync("profile")) {
    const m = f.match(/^pin-(.+)\.svg$/);
    if (m && !(Number(m[1]) >= 1 && Number(m[1]) <= pins.length)) rmSync(`profile/${f}`);
  }
} else {
  throw new Error("list か icons か readme を指定する");
}
