const fs = require("fs");
const path = require("path");

const treeUrl = "https://api.github.com/repos/wrkout/exercises.json/git/trees/master?recursive=1";
const rawBaseUrl = "https://raw.githubusercontent.com/wrkout/exercises.json/master";
const outDir = path.join(__dirname, "..", "sql");
const outFile = path.join(outDir, "wrkout_source_exercises.json");

async function readJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return response.json();
}

async function main() {
  const tree = await readJson(treeUrl);
  const paths = (tree.tree || []).filter(item => /^exercises\/[^/]+\/exercise\.json$/.test(item.path)).map(item => item.path);
  const rows = [];

  for (let index = 0; index < paths.length; index += 25) {
    const chunk = paths.slice(index, index + 25);
    const items = await Promise.all(chunk.map(async itemPath => ({ path: itemPath, json: await readJson(`${rawBaseUrl}/${itemPath}`) })));
    rows.push(...items);
  }

  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(outFile, `${JSON.stringify(rows, null, 2)}\n`);
  console.log(JSON.stringify({ file: outFile, exercises: rows.length, truncated: tree.truncated || false }, null, 2));
}

main().catch(error => {
  console.error(error.message);
  process.exit(1);
});
