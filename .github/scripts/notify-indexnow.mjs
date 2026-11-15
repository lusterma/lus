import { execFileSync } from "node:child_process";

const host = "www.kikai.work";
const origin = `https://${host}`;
const key = "cdc2cd78465a40d89fa9ce615d439fc6";
const keyLocation = `${origin}/${key}.txt`;

function changedFiles() {
  const before = process.env.INDEXNOW_BEFORE;
  try {
    if (before && !/^0+$/.test(before)) {
      return execFileSync("git", ["diff", "--name-only", before, "HEAD"], {
        encoding: "utf8",
      })
        .split(/\r?\n/)
        .filter(Boolean);
    }
  } catch (error) {
    console.warn(`Could not compare with the previous commit: ${error.message}`);
  }

  return execFileSync("git", ["show", "--pretty=", "--name-only", "HEAD"], {
    encoding: "utf8",
  })
    .split(/\r?\n/)
    .filter(Boolean);
}

const files = changedFiles();
const urls = new Set();
const addAll = () => {
  urls.add(`${origin}/`);
  urls.add(`${origin}/repair/`);
  urls.add(`${origin}/cosen-jp/`);
};

for (const file of files) {
  if (
    file === "sitemap.xml" ||
    file === "robots.txt" ||
    file === "CNAME" ||
    file === "404.html" ||
    file === "favicon.png" ||
    file === `${key}.txt` ||
    file.startsWith("images/")
  ) {
    addAll();
  } else if (file === "index.html" || file === "modal.js") {
    urls.add(`${origin}/`);
  } else if (file.startsWith("repair/")) {
    urls.add(`${origin}/repair/`);
  } else if (file.startsWith("cosen-jp/")) {
    urls.add(`${origin}/cosen-jp/`);
  }
}

if (urls.size === 0) {
  console.log("No public page URLs changed; IndexNow notification skipped.");
  process.exit(0);
}

const response = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "content-type": "application/json; charset=utf-8" },
  body: JSON.stringify({
    host,
    key,
    keyLocation,
    urlList: [...urls],
  }),
});

console.log(`IndexNow notified for ${urls.size} URL(s); status ${response.status}.`);
if (![200, 202].includes(response.status)) {
  const detail = await response.text();
  throw new Error(`IndexNow rejected the request: ${detail || response.statusText}`);
}
