"use strict";

const fs = require("fs");
const path = require("path");

const BASE = "https://mhworld.kiranico.com";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36";
const CACHE = path.join(process.env.TEMP || "C:\\Users\\Arthur\\AppData\\Local\\Temp", "opencode", "kiranico-cache");
const DATA_FILE = path.join(__dirname, "..", "items-data.js");

fs.mkdirSync(CACHE, { recursive: true });

const ENT = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
  aacute: "á", agrave: "à", acirc: "â", atilde: "ã", auml: "ä", aring: "å",
  eacute: "é", egrave: "è", ecirc: "ê", euml: "ë",
  iacute: "í", igrave: "ì", icirc: "î", iuml: "ï",
  oacute: "ó", ograve: "ò", ocirc: "ô", otilde: "õ", ouml: "ö",
  uacute: "ú", ugrave: "ù", ucirc: "û", uuml: "ü",
  yacute: "ý", yuml: "ÿ", ntilde: "ñ", ccedil: "ç",
  Aacute: "Á", Agrave: "À", Acirc: "Â", Atilde: "Ã", Auml: "Ä", Aring: "Å",
  Eacute: "É", Egrave: "È", Ecirc: "Ê", Euml: "Ë",
  Iacute: "Í", Igrave: "Ì", Icirc: "Î", Iuml: "Ï",
  Oacute: "Ó", Ograve: "Ò", Ocirc: "Ô", Otilde: "Õ", Ouml: "Ö",
  Uacute: "Ú", Ugrave: "Ù", Ucirc: "Û", Uuml: "Ü",
  Yacute: "Ý", Ntilde: "Ñ", Ccedil: "Ç",
  ordm: "º", ordf: "ª", deg: "°", times: "×", divide: "÷",
  hellip: "…", mdash: "—", ndash: "–", lsquo: "‘", rsquo: "’",
  ldquo: "“", rdquo: "”", bull: "•", middot: "·", copy: "©", reg: "®", trade: "™",
  Otilde: "Õ", otilde: "õ", Oacute: "Ó", oacute: "ó", Eacute: "É", eacute: "é"
};

function decodeEntities(value) {
  return String(value == null ? "" : value).replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]+);/g, (match, body) => {
    if (body[0] === "#") {
      const hex = body[1] && body[1].toLowerCase() === "x";
      const code = parseInt(body.slice(hex ? 2 : 1), hex ? 16 : 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : match;
    }
    return Object.prototype.hasOwnProperty.call(ENT, body) ? ENT[body] : match;
  });
}

function text(value) {
  if (value == null) return "";
  return decodeEntities(String(value).replace(/<br\s*\/?>/gi, " ").replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function cacheKey(route) {
  return route.replace(/[^a-z0-9]+/gi, "_").replace(/^_+|_+$/g, "") || "root";
}

async function getPage(route) {
  const file = path.join(CACHE, cacheKey(route) + ".html");
  if (fs.existsSync(file)) {
    return fs.promises.readFile(file, "utf8");
  }
  let lastError = null;
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const response = await fetch(BASE + route, {
        headers: {
          "User-Agent": UA,
          "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.7",
          Accept: "text/html,application/xhtml+xml"
        }
      });
      if (!response.ok) throw new Error("HTTP " + response.status + " em " + route);
      const html = await response.text();
      await fs.promises.writeFile(file, html, "utf8");
      await sleep(220);
      return html;
    } catch (error) {
      lastError = error;
      await sleep(700 * attempt);
    }
  }
  throw lastError;
}

function headerPositions(html) {
  const positions = [];
  const re = /<h6 class="element-header">([\s\S]*?)<\/h6>/g;
  let match;
  while ((match = re.exec(html))) {
    positions.push({ name: text(match[1]), start: match.index, contentStart: re.lastIndex });
  }
  return positions;
}

function sectionSlice(html, name) {
  const headers = headerPositions(html);
  const index = headers.findIndex((h) => h.name === name);
  if (index < 0) return "";
  const start = headers[index].contentStart;
  const end = index + 1 < headers.length ? headers[index + 1].start : html.length;
  return html.slice(start, end);
}

const RANK_MAP = { "Ranque -": "low", "Ranque +": "high", "Ranque Mestre": "master" };

function parseDropColumns(sectionHtml) {
  const result = { low: [], high: [], master: [] };
  if (!sectionHtml) return result;
  const colRe = /<div class="col-lg-4">([\s\S]*?)(?=<div class="col-lg-4">|$)/g;
  let colMatch;
  while ((colMatch = colRe.exec(sectionHtml))) {
    const chunk = colMatch[1];
    const rankMatch = chunk.match(/<h6>(Ranque [^\s<]+(?:\s+Mestre)?)<\/h6>/);
    let rank = null;
    if (rankMatch) {
      const label = text(rankMatch[1]);
      rank = RANK_MAP[label] || null;
    }
    if (!rank) continue;
    const seen = new Set();
    const itemRe = /<a href="\/pt-BR\/items\/[^"]*"><img[^>]*><span>([\s\S]*?)<\/span>/g;
    let itemMatch;
    while ((itemMatch = itemRe.exec(chunk))) {
      const name = text(itemMatch[1]);
      if (!name || seen.has(name)) continue;
      seen.add(name);
      result[rank].push(name);
    }
  }
  return result;
}

function parseEquipment(sectionHtml) {
  const weapons = [];
  const armor = [];
  if (!sectionHtml) return { weapons, armor };
  const seenW = new Set();
  const seenA = new Set();
  const weaponRe = /<a href="\/pt-BR\/weapons\/([^\/"]+)\/[^"]*">([\s\S]*?)<\/a>/g;
  let m;
  while ((m = weaponRe.exec(sectionHtml))) {
    const id = "w-" + m[1];
    if (seenW.has(id)) continue;
    seenW.add(id);
    weapons.push({ id, name: text(m[2]) });
  }
  const armorRe = /<a href="\/pt-BR\/armorseries\/([^\/"]+)\/[^"]*">([\s\S]*?)<\/a>/g;
  while ((m = armorRe.exec(sectionHtml))) {
    const id = "a-" + m[1];
    if (seenA.has(id)) continue;
    seenA.add(id);
    armor.push({ id, name: text(m[2]) });
  }
  return { weapons, armor };
}

function readData() {
  const raw = fs.readFileSync(DATA_FILE, "utf8");
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  return JSON.parse(raw.slice(start, end + 1));
}

const CAPTURE_RE = /^capture\b/i;
const GENERIC_REWARDS = new Set([
  "Prêmios de Progresso no Cerco",
  "Prêmios de Progresso",
  "Prêmios da Investigação",
  "Presente dos Pega-insetos",
  "Prêmio de talha do liche"
]);
const PART_ACTION_RE = /^(quebre|parta|corte)\b/i;
const RANKS = ["low", "high", "master"];

function tableTitle(tableHtml) {
  const first = tableHtml.match(/<tr[\s\S]*?<\/tr>/);
  if (!first) return "";
  const td = first[0].match(/<td[^>]*>([\s\S]*?)<\/td>/);
  return td ? text(td[1]) : "";
}

function parseRewardRows(tableHtml) {
  const rows = [];
  for (const row of tableHtml.matchAll(/<tr[\s\S]*?<\/tr>/g)) {
    const cells = [...row[0].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)];
    if (cells.length < 2) continue;
    const name = text(cells[0][1]);
    const pctMatch = text(cells[1][1]).match(/(\d+)%/);
    if (!name || !pctMatch) continue;
    rows.push({ name, pct: parseInt(pctMatch[1], 10) });
  }
  return rows;
}

// Colunas "col-lg-4" de uma seção, indexadas por rank (low/high/master).
// Cada coluna contém as tabelas daquele rank.
function rankColumns(sectionHtml) {
  const cols = { low: [], high: [], master: [] };
  if (!sectionHtml) return cols;
  const colRe = /<div class="col-lg-4">([\s\S]*?)(?=<div class="col-lg-4">|$)/g;
  let match;
  while ((match = colRe.exec(sectionHtml))) {
    const chunk = match[1];
    const rankMatch = chunk.match(/<h6>(Ranque [^<]+)<\/h6>/);
    let rank = null;
    if (rankMatch) rank = RANK_MAP[text(rankMatch[1])] || null;
    if (!rank) continue;
    const tables = [...chunk.matchAll(/<table[\s\S]*?<\/table>/g)];
    cols[rank] = tables.map((t) => t[0]);
  }
  return cols;
}

// Talhas (carves) por rank. Cada tabela tem um título de origem
// (ex.: "Talha", "Cauda Talhada", "Material Caído") e linhas item+porcentagem.
function parseCarvesByRank(sectionHtml) {
  const cols = rankColumns(sectionHtml);
  const out = { low: [], high: [], master: [] };
  for (const rank of RANKS) {
    for (const tbl of cols[rank]) {
      const rewards = parseRewardRows(tbl);
      if (!rewards.length) continue;
      out[rank].push({ source: tableTitle(tbl), rewards });
    }
  }
  return out;
}

// Recompensas por quebrar/cortar parte, por rank.
// Ex.: "Cabeça - Anjanath" -> Presa de Anjanath 62%, Focinhosso 35%, Placa 3%.
// A cauda é cortada (não quebrada); as demais partes são quebradas.
function parsePartBreaksByRank(sectionHtml) {
  const cols = rankColumns(sectionHtml);
  const out = { low: [], high: [], master: [] };
  for (const rank of RANKS) {
    for (const tbl of cols[rank]) {
      const title = tableTitle(tbl);
      if (!title || CAPTURE_RE.test(title) || GENERIC_REWARDS.has(title)) continue;
      let part;
      let action;
      if (PART_ACTION_RE.test(title)) {
        action = "Quebrar";
        part = title.replace(PART_ACTION_RE, "").trim();
      } else {
        const match = title.match(/^(.+?)\s+-\s+(.+)$/);
        if (!match) continue;
        part = match[1].trim();
        action = /cauda/i.test(part) ? "Cortar" : "Quebrar";
      }
      if (!part) continue;
      const rewards = parseRewardRows(tbl);
      if (!rewards.length) continue;
      out[rank].push({ part, action, rewards });
    }
  }
  return out;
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
  const limit = Number(process.env.LIMIT || 0);
  const targets = limit > 0 ? monsters.slice(0, limit) : monsters;

  console.log("Buscando lista de monstros...");
  const listHtml = await getPage("/pt-BR/monsters");
  const linkByHash = new Map();
  for (const match of listHtml.matchAll(/href="(\/pt-BR\/monsters\/[^"]+)"/g)) {
    const route = match[1];
    const parts = route.split("/");
    const hash = parts[3];
    if (hash) linkByHash.set(hash, route);
  }

  let done = 0;
  for (const monster of targets) {
    const hash = monster.id.replace(/^m-/, "");
    let route = linkByHash.get(hash);
    if (!route) route = "/pt-BR/monsters/" + hash;
    try {
      const html = await getPage(route);
      const carve = parseDropColumns(sectionSlice(html, "Talha"));
      const rewards = parseDropColumns(sectionSlice(html, "Prêmios"));
      const dropsByRank = { low: [], high: [], master: [] };
      for (const rank of ["low", "high", "master"]) {
        const seen = new Set();
        for (const name of [...carve[rank], ...rewards[rank]]) {
          if (!name || seen.has(name)) continue;
          seen.add(name);
          dropsByRank[rank].push(name);
        }
      }
      const equip = parseEquipment(sectionSlice(html, "Equipamento"));
      const partBreaksByRank = parsePartBreaksByRank(sectionSlice(html, "Prêmios"));
      const carvesByRank = parseCarvesByRank(sectionSlice(html, "Talha"));
      monster.dropsByRank = dropsByRank;
      monster.craftWeapons = equip.weapons;
      monster.craftArmor = equip.armor;
      monster.partBreaksByRank = partBreaksByRank;
      monster.carvesByRank = carvesByRank;
      // Compatibilidade: mantém partBreaks achatado (todos os ranks).
      monster.partBreaks = partBreaksByRank.low.concat(partBreaksByRank.high, partBreaksByRank.master);
      monster.drops = dropsByRank.low.concat(dropsByRank.high, dropsByRank.master);
      done += 1;
      console.log(
        "  [" + done + "/" + monsters.length + "] " + monster.name +
        " | low " + dropsByRank.low.length +
        " high " + dropsByRank.high.length +
        " master " + dropsByRank.master.length +
        " | partes " + monster.partBreaks.length +
        " | talhas L/H/M " + carvesByRank.low.length + "/" + carvesByRank.high.length + "/" + carvesByRank.master.length +
        " | armas " + equip.weapons.length +
        " armaduras " + equip.armor.length
      );
    } catch (error) {
      console.error("  FALHA " + monster.name + ": " + error.message);
    }
  }

  writeData(data);
  console.log("\nConcluído: " + done + "/" + monsters.length + " monstros atualizados.");
  console.log("Arquivo: " + DATA_FILE);
}

main().catch((error) => {
  console.error("Falha:", error);
  process.exitCode = 1;
});