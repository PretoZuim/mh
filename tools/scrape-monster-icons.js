"use strict";

const fs = require("fs");
const path = require("path");

const BASE = "https://mhworld.kiranico.com";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36";
const CACHE = path.join(process.env.TEMP || "C:\\Users\\Arthur\\AppData\\Local\\Temp", "opencode", "kiranico-cache");
const ROOT = path.join(__dirname, "..");
const DATA_FILE = path.join(ROOT, "items-data.js");
const ICON_DIR = path.join(ROOT, "img", "monsters");

fs.mkdirSync(CACHE, { recursive: true });
fs.mkdirSync(ICON_DIR, { recursive: true });

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function cacheKey(route) {
  return route.replace(/[^a-z0-9]+/gi, "_").replace(/^_+|_+$/g, "") || "root";
}

async function getText(route) {
  const file = path.join(CACHE, cacheKey(route) + ".html");
  if (fs.existsSync(file)) return fs.promises.readFile(file, "utf8");
  let lastError = null;
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const response = await fetch(BASE + route, {
        headers: { "User-Agent": UA, "Accept-Language": "pt-BR,pt;q=0.9", Accept: "text/html" }
      });
      if (!response.ok) throw new Error("HTTP " + response.status + " em " + route);
      const html = await response.text();
      await fs.promises.writeFile(file, html, "utf8");
      await sleep(150);
      return html;
    } catch (error) {
      lastError = error;
      await sleep(600 * attempt);
    }
  }
  throw lastError;
}

async function download(url, dest) {
  if (fs.existsSync(dest) && fs.statSync(dest).size > 0) return true;
  let lastError = null;
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const response = await fetch(url, { headers: { "User-Agent": UA } });
      if (!response.ok) throw new Error("HTTP " + response.status + " " + url);
      const buffer = Buffer.from(await response.arrayBuffer());
      await fs.promises.writeFile(dest, buffer);
      await sleep(60);
      return true;
    } catch (error) {
      lastError = error;
      await sleep(600 * attempt);
    }
  }
  throw lastError;
}

function readData() {
  const raw = fs.readFileSync(DATA_FILE, "utf8");
  return JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1));
}

function writeData(payload) {
  const json = JSON.stringify(payload)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
  fs.writeFileSync(DATA_FILE, "window.CATALOG_DATA = " + json + ";\n", "utf8");
}

async function main() {
  const data = readData();
  const monsters = data.items.filter((item) => item.category === "monsters");

  console.log("Buscando lista de monstros...");
  const listHtml = await getText("/pt-BR/monsters");

  const iconByHash = new Map();
  for (const row of listHtml.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)) {
    const link = row[1].match(/href="\/pt-BR\/monsters\/([^\/"]+)\/[^"]*"/);
    if (!link) continue;
    const icon = row[1].match(/<img class="img-fluid" width="48" src="([^"]+)"/);
    if (!icon) continue;
    iconByHash.set(link[1], icon[1]);
  }
  console.log("Ícones encontrados na lista:", iconByHash.size);

  let done = 0;
  let failed = 0;
  for (const monster of monsters) {
    const hash = monster.id.replace(/^m-/, "");
    const url = iconByHash.get(hash);
    if (!url) {
      failed += 1;
      continue;
    }
    const dest = path.join(ICON_DIR, hash + ".png");
    try {
      await download(url, dest);
      monster.icon = "img/monsters/" + hash + ".png";
      done += 1;
    } catch (error) {
      failed += 1;
      console.error("  FALHA " + monster.name + ": " + error.message);
    }
  }

  writeData(data);
  console.log("\nConcluído: " + done + " ícones baixados, " + failed + " sem ícone.");
  console.log("Pasta: " + ICON_DIR);
}

main().catch((error) => {
  console.error("Falha:", error);
  process.exitCode = 1;
});