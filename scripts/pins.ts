// プロフィールの「固定済み」（最大6件）を読み、pin カードの生成と README の Projects 欄をそれに合わせる。
// 使い方:
//   bun scripts/pins.ts list    … 固定済みを GITHUB_OUTPUT に owner_N / repo_N（N は 1〜6）として書く
//   bun scripts/pins.ts readme  … README の <!-- pins:start --> 〜 <!-- pins:end --> を作り直し、使わない pin カードを消す
// 必要な環境変数: GITHUB_TOKEN、GITHUB_REPOSITORY_OWNER（list と readme の両方）

import { appendFileSync, readdirSync, rmSync } from "node:fs";

const MAX = 6;
const login = process.env.GITHUB_REPOSITORY_OWNER;
const token = process.env.GITHUB_TOKEN;
if (!login || !token) throw new Error("GITHUB_TOKEN と GITHUB_REPOSITORY_OWNER が必要");

type Pin = { owner: string; name: string; url: string };

async function pinned(): Promise<Pin[]> {
  const query = `query($login:String!){user(login:$login){pinnedItems(first:${MAX},types:REPOSITORY){nodes{... on Repository{name url owner{login}}}}}}`;
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables: { login } }),
  });
  const json: any = await res.json();
  if (!res.ok || json.errors) throw new Error(`固定済みを取得できない: ${JSON.stringify(json.errors ?? res.status)}`);
  return json.data.user.pinnedItems.nodes.map((n: any) => ({ owner: n.owner.login, name: n.name, url: n.url }));
}

const pins = await pinned();
const mode = process.argv[2];

if (mode === "list") {
  const out = process.env.GITHUB_OUTPUT;
  if (!out) throw new Error("GITHUB_OUTPUT が無い");
  pins.forEach((p, i) => appendFileSync(out, `owner_${i + 1}=${p.owner}\nrepo_${i + 1}=${p.name}\n`));
  console.log(pins.map((p) => `${p.owner}/${p.name}`).join("\n"));
} else if (mode === "readme" && pins.length === 0) {
  // 固定済みが一時的に0件でも Projects 欄を空にしない（今の README とカードを残す）
  console.log("固定済みが0件のため、README と pin カードは変更しない");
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
  throw new Error("list か readme を指定する");
}
