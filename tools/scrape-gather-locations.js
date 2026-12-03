"use strict";

const fs = require("fs");
const path = require("path");

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36";
const CACHE = path.join(process.env.TEMP || "C:\\Users\\Arthur\\AppData\\Local\\Temp", "opencode", "fextralife-cache");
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

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }
function ck(route) { return route.replace(/[^a-z0-9]+/gi, "_").replace(/^_+|_+$/g, "") + ".html"; }

async function getPage(route) {
  const file = path.join(CACHE, ck(route) + ".html");
  if (fs.existsSync(file)) return fs.readFileSync(file, "utf8");
  let lastError = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch("https://monsterhunterworld.wiki.fextralife.com/" + route, {
        headers: { "User-Agent": UA, "Accept-Language": "pt-BR,pt;q=0.9" }
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const html = await res.text();
      fs.writeFileSync(file, html, "utf8");
      await sleep(120);
      return html;
    } catch (e) { lastError = e; await sleep(500 * attempt); }
  }
  throw lastError;
}

const AREA_PT = {
  "Ancient Forest": "Floresta Ancestral",
  "Wildspire Waste": "Ermo Selvagulha",
  "Coral Highlands": "Planaltos Coralinos",
  "Rotten Vale": "Vale Putrefato",
  "Elder's Recess": "Fenda do Ancião",
  "Hoarfrost Reach": "Fronteira Glacial",
  "Guiding Lands": "As Terras-Guias",
  "Caverns of El Dorado": "Cavernas de El Dorado",
  "Arena": "Arena",
  "Special Arena": "Arena Especial",
  "Seliana Supply": "Suprimentos de Seliana"
};

const GATHER = {
  "Erva Antídoto": "Antidote_Herb",
  "Erva de Fogo": "Fire_Herb",
  "Samambaia d'Água": "Flowfern",
  "Erva da Neve": "Snow_Herb",
  "Erva Sonífera": "Sleep_Herb",
  "Hera": "Ivy",
  "Pimenta Ardente": "Hot_Pepper",
  "Broto de Capim-da-noite": "Gloamgrass_Bud",
  "Erva Verde": "Green_Herb",
  "Noz de Fumo": "Smokenut",
  "Noz de Dispersão": "Scatternut",
  "Fruta Antidragão": "Dragonfell_Berry",
  "Mel": "Honey",
  "Cogumelo Azul": "Blue_Mushroom",
  "Mandrágora": "Mandragora",
  "Amarguinseto": "Bitterbug",
  "Lampejinseto": "Flashbug",
  "Inseto-deus": "Godbug",
  "Insetrovão": "Thunderbug",
  "Insetisca": "Baitbug",
  "Chifre de Kelbi": "Kelbi_Horn",
  "Lumimusgo": "Brightmoss",
  "Frasco Vazio": "Empty_Bottle",
  "Pedra": "Stone",
  "Bola de Neve": "Snowball",
  "Nitromelo": "Nitroshroom",
  "Cogumelo Venenoso": "Toadstool",
  "Paramelo": "Parashroom",
  "Eufungoria": "Exciteshroom",
  "Cogugélido": "Chillshroom",
  "Flagelo do Diabo": "Devil's_Blight"
};

function parseLocationTable(html) {
  for (const table of html.match(/<table[\s\S]*?<\/table>/g) || []) {
    const rows = table.match(/<tr[\s\S]*?<\/tr>/g) || [];
    if (!rows.length) continue;
    const first = text(rows[0]);
    if (/^Locations with\b/i.test(first)) {
      const out = [];
      for (const row of rows.slice(1)) {
        const cells = (row.match(/<t[dh]\b[^>]*>[\s\S]*?<\/t[dh]>/g) || []).map(text);
        if (cells.length < 2) continue;
        const loc = cells[0];
        const areas = cells[1];
        const amount = cells[2] || "";
        if (!loc || !areas) continue;
        if (/^Location Name$/i.test(loc)) continue;
        out.push({ loc, areas, amount });
      }
      if (out.length) return out;
    }
    if (/^Location Name\b/i.test(first)) {
      const out = [];
      for (const row of rows.slice(1)) {
        const cells = (row.match(/<t[dh]\b[^>]*>[\s\S]*?<\/t[dh]>/g) || []).map(text);
        if (!cells.length) continue;
        const locCell = cells[0];
        const amount = cells[1] || "";
        const m = locCell.match(/^(.*?)\s*\(?\s*(?:Area|Areas)\s*([\d,\s and]+)\)?/i);
        let loc = locCell;
        let areas = "";
        if (m) { loc = m[1].trim(); areas = m[2].replace(/\s+and\s+/gi, ", ").replace(/\s+/g, " ").trim(); }
        if (!loc) continue;
        if (/Tailraider Safari/i.test(loc)) continue;
        out.push({ loc, areas, amount });
      }
      if (out.length) return out;
    }
  }
  return [];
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
  const byName = new Map();
  for (const item of data.items) if (item.category === "consumables") byName.set(item.name, item);

  let updated = 0;
  let entries = 0;
  let failed = 0;

  for (const [ptName, page] of Object.entries(GATHER)) {
    const item = byName.get(ptName);
    if (!item) { console.log("  sem item:", ptName); continue; }
    try {
      const html = await getPage(page);
      const locs = parseLocationTable(html);
      if (!locs.length) { console.log("  sem tabela:", ptName); continue; }
      const existing = (item.obtain || []).filter((o) => o.type !== "area");
      const seen = new Set();
      const added = [];
      for (const l of locs) {
        const areaPt = AREA_PT[l.loc] || l.loc;
        const area = areaPt + " " + l.areas;
        if (seen.has(area)) continue;
        seen.add(area);
        const qty = String(l.amount || "").replace(/^x\s*/i, "").replace(/\s*\(.*\)\s*$/, "").trim();
        added.push({ type: "area", rank: "Geral", area, method: "Coleta", qty });
      }
      if (!added.length) continue;
      item.obtain = existing.concat(added);
      updated += 1;
      entries += added.length;
      console.log("  OK", ptName, "->", added.length, "áreas");
    } catch (e) {
      failed += 1;
      console.log("  FALHA", ptName, e.message);
    }
  }

  writeData(data);
  console.log("Consumíveis atualizados: " + updated + " | entradas: " + entries + " | falhas: " + failed);
  console.log("Arquivo: " + DATA_FILE);
}

main().catch((e) => { console.error("Falha:", e); process.exitCode = 1; });