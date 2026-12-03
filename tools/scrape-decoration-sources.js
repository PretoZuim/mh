"use strict";

const fs = require("fs");
const path = require("path");

const CACHE = path.join(process.env.TEMP || "C:\\Users\\Arthur\\AppData\\Local\\Temp", "opencode", "kiranico-cache");
const DATA_FILE = path.join(__dirname, "..", "items-data.js");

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
  ldquo: "“", rdquo: "”", bull: "•", middot: "·", copy: "©", reg: "®", trade: "™"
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

function rankOfFeystone(name) {
  return /Ancestral|Talhada|Selada|Fundição/.test(name) ? "Ranque Mestre" : "Ranque +";
}

function main() {
  const file = path.join(CACHE, "pt_BR_decorations.html");
  if (!fs.existsSync(file)) throw new Error("Cache de adornos não encontrado: " + file);
  const html = fs.readFileSync(file, "utf8");
  const rows = html.match(/<tr\b[^>]*>[\s\S]*?<\/tr>/g) || [];
  if (!rows.length) throw new Error("Nenhuma linha na tabela de adornos.");

  const headerCells = (rows[0].match(/<t[dh]\b[^>]*>[\s\S]*?<\/t[dh]>/g) || []).map(text);
  const feystones = headerCells.slice(2).filter(Boolean);
  console.log("Pedras Fey:", feystones.join(", "));

  const data = readData();
  const byHash = new Map();
  for (const item of data.items) {
    if (item.category === "decorations") byHash.set(item.id.replace(/^d-/, ""), item);
  }

  let updated = 0;
  let entries = 0;
  for (const row of rows.slice(1)) {
    const cells = (row.match(/<td\b[^>]*>[\s\S]*?<\/td>/g) || []);
    if (cells.length < 3) continue;
    const link = cells[0].match(/href="\/pt-BR\/items\/([^/"]+)\/[^"]*"/);
    if (!link) continue;
    const item = byHash.get(link[1]);
    if (!item) continue;

    const feystoneCells = cells.slice(2);
    const sources = [];
    feystoneCells.forEach((cell, index) => {
      const chance = text(cell);
      const name = feystones[index];
      if (!chance || !name) return;
      sources.push({ type: "feystone", rank: rankOfFeystone(name), feystone: name, method: "Avaliar", chance });
    });
    if (!sources.length) continue;

    const existing = (item.obtain || []).filter((o) => o.type !== "feystone");
    item.obtain = existing.concat(sources);
    updated += 1;
    entries += sources.length;
  }

  writeData(data);
  console.log("Adornos atualizados: " + updated + " | entradas de pedra fey: " + entries);
  console.log("Arquivo: " + DATA_FILE);
}

try {
  main();
} catch (error) {
  console.error("Falha:", error);
  process.exitCode = 1;
}