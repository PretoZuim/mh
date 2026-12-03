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

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function cacheKey(route) {
  return route.replace(/[^a-z0-9]+/gi, "_").replace(/^_+|_+$/g, "") || "root";
}

async function getPage(route) {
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
      await sleep(60);
      return html;
    } catch (error) {
      lastError = error;
      await sleep(600 * attempt);
    }
  }
  throw lastError;
}

function readCache(file) {
  const p = path.join(CACHE, file);
  return fs.existsSync(p) ? fs.readFileSync(p, "utf8") : "";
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

function sectionByPredicate(html, predicate) {
  const headers = headerPositions(html);
  const index = headers.findIndex(predicate);
  if (index < 0) return "";
  const start = headers[index].contentStart;
  const end = index + 1 < headers.length ? headers[index + 1].start : html.length;
  return html.slice(start, end);
}

function parseQty(cell) {
  const m = String(cell).match(/x\s*(\d+)/);
  return m ? Number(m[1]) : 1;
}

function parseWeaponRecipe(section) {
  const recipe = [];
  let cost = "";
  const costMatch = section.match(/Custo<\/td>\s*<td[^>]*>([\s\S]*?)<\/td>/);
  if (costMatch) cost = text(costMatch[1]);
  for (const row of section.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)) {
    const cells = [...row[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)].map((m) => m[1]);
    if (cells.length < 3) continue;
    const action = text(cells[0]);
    const nameMatch = cells[1].match(/<a href="\/pt-BR\/items\/[^"]*"><img[^>]*><span>([\s\S]*?)<\/span>/);
    if (!nameMatch) continue;
    const name = text(nameMatch[1]);
    if (!name) continue;
    recipe.push({ action, name, qty: parseQty(cells[2]) });
  }
  return { recipe, cost };
}

function parseArmorRecipe(section) {
  const recipe = [];
  for (const row of section.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)) {
    const cells = [...row[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)].map((m) => m[1]);
    if (cells.length < 2) continue;
    const nameMatch = cells[0].match(/<a href="\/pt-BR\/items\/[^"]*"><img[^>]*><span>([\s\S]*?)<\/span>/);
    if (!nameMatch) continue;
    const name = text(nameMatch[1]);
    if (!name) continue;
    recipe.push({ name, qty: parseQty(cells[1]) });
  }
  return recipe;
}

function parseObtain(section) {
  const obtain = [];
  for (const row of section.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)) {
    const cells = [...row[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)].map((m) => m[1]);
    if (!cells.length) continue;
    const t = cells.map(text);
    if (cells[1] && /\/pt-BR\/monsters\//.test(cells[1])) {
      const mm = cells[1].match(/<span>([\s\S]*?)<\/span>/);
      obtain.push({ type: "monster", rank: t[0], monster: mm ? text(mm[1]) : "", method: t[2], qty: parseQty(t[3]), chance: t[4] || "" });
      continue;
    }
    if (cells[0] && /\/pt-BR\/quests\//.test(cells[0])) continue;
    if (/^Ranque/.test(t[0])) {
      const rank = t[0];
      const area = t[1];
      let method, qty, chance;
      if (cells.length >= 7) { method = t[4]; qty = parseQty(t[5]); chance = t[6]; }
      else { method = t[2]; qty = parseQty(t[3]); chance = t[4] || ""; }
      if (area) obtain.push({ type: "area", rank, area, method, qty, chance });
    }
  }
  return obtain;
}

function parseCraftingList(html) {
  const map = new Map();
  for (const row of html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)) {
    const cells = [...row[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)].map((m) => m[1]);
    if (cells.length < 3) continue;
    const itemMatch = cells[0].match(/href="\/pt-BR\/items\/([^/"]+)\/[^"]*"/);
    if (!itemMatch) continue;
    const hash = itemMatch[1];
    const recipe = [];
    for (const ing of cells[2].matchAll(/href="\/pt-BR\/items\/[^"]*"[^>]*>[\s\S]*?<span>([\s\S]*?)<\/span>/g)) {
      const name = text(ing[1]);
      if (name) recipe.push({ name, qty: 1 });
    }
    if (recipe.length) map.set(hash, recipe);
  }
  return map;
}

function parseCharmRecipes(html) {
  const start = html.indexOf('id="acce"');
  if (start < 0) return [];
  const seg = html.slice(start);
  const end = seg.indexOf("</table>");
  const section = end >= 0 ? seg.slice(0, end) : seg;
  const recipes = [];
  for (const row of section.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)) {
    const cells = [...row[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)].map((m) => m[1]);
    if (cells.length < 4) { recipes.push([]); continue; }
    const recipe = [];
    for (const mat of cells[3].matchAll(/<a href="\/pt-BR\/items\/[^"]*">([\s\S]*?)<\/a>\s*x(\d+)/g)) {
      const name = text(mat[1]);
      if (name) recipe.push({ name, qty: Number(mat[2]) });
    }
    recipes.push(recipe);
  }
  return recipes;
}

function buildRouteMaps() {
  const weapons = new Map();
  for (let type = 0; type <= 13; type++) {
    const html = readCache("pt_BR_weapons_type_" + type + ".html");
    for (const m of html.matchAll(/href="(\/pt-BR\/weapons\/[^"]+)"/g)) {
      const parts = m[1].split("/");
      if (parts[3]) weapons.set(parts[3], m[1]);
    }
  }
  const armor = new Map();
  for (let rarity = 1; rarity <= 12; rarity++) {
    const html = readCache("pt_BR_armorseries_rarity_" + rarity + ".html");
    for (const m of html.matchAll(/href="(\/pt-BR\/armorseries\/[^"]+)"/g)) {
      const parts = m[1].split("/");
      if (parts[3]) armor.set(parts[3], m[1]);
    }
  }
  const items = new Map();
  for (const file of ["pt_BR_items.html", "pt_BR_items_type_1.html", "pt_BR_items_type_2.html", "pt_BR_items_type_3.html", "pt_BR_items_type_5.html"]) {
    const html = readCache(file);
    for (const m of html.matchAll(/href="(\/pt-BR\/items\/[^"]+)"/g)) {
      const parts = m[1].split("/");
      if (parts[3]) items.set(parts[3], m[1]);
    }
  }
  const decorations = new Map();
  {
    const html = readCache("pt_BR_decorations.html");
    for (const m of html.matchAll(/href="(\/pt-BR\/items\/[^"]+)"/g)) {
      const parts = m[1].split("/");
      if (parts[3]) decorations.set(parts[3], m[1]);
    }
  }
  return { weapons, armor, items, decorations };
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
  const maps = buildRouteMaps();
  const craftRecipes = parseCraftingList(readCache("pt_BR_crafting.html"));
  const charmRecipes = parseCharmRecipes(readCache("pt_BR_armorseries.html"));
  console.log("Rotas: armas " + maps.weapons.size + ", armaduras " + maps.armor.size + ", itens " + maps.items.size + ", adornos " + maps.decorations.size);
  console.log("Receitas de criação: " + craftRecipes.size + ", receitas de amuletos: " + charmRecipes.length);

  const charmList = data.items.filter((item) => item.category === "charms");
  charmList.forEach((item, index) => {
    const recipe = charmRecipes[index];
    if (recipe && recipe.length) item.recipe = recipe;
  });

  let targets = data.items.filter((item) => ["weapons", "armor", "materials", "consumables", "decorations"].includes(item.category));
  const onlyCategory = process.env.CATEGORY || "";
  if (onlyCategory) targets = targets.filter((item) => item.category === onlyCategory);
  const limit = Number(process.env.LIMIT || 0);
  const list = limit > 0 ? targets.slice(0, limit) : targets;

  let done = 0;
  let skipped = 0;
  let failed = 0;

  for (const item of list) {
    const hash = item.id.replace(/^[a-z]+-/, "");
    let route = null;
    if (item.category === "weapons") route = maps.weapons.get(hash);
    else if (item.category === "armor") route = maps.armor.get(hash);
    else if (item.category === "decorations") route = maps.decorations.get(hash) || maps.items.get(hash);
    else route = maps.items.get(hash);

    if (!route) { skipped += 1; continue; }

    try {
      const html = await getPage(route);
      if (item.category === "weapons") {
        const section = sectionByPredicate(html, (h) => h.name === "Mat. Necessários");
        const { recipe, cost } = parseWeaponRecipe(section);
        if (recipe.length) { item.recipe = recipe; item.cost = cost; }
      } else if (item.category === "armor") {
        const section = sectionByPredicate(html, (h) => /materials$/.test(h.name));
        const recipe = parseArmorRecipe(section);
        if (recipe.length) item.recipe = recipe;
      } else if (item.category === "charms") {
        // charms handled above from the armor page
      } else {
        const section = sectionByPredicate(html, (h) => /^Where to find\b/.test(h.name));
        const obtain = parseObtain(section);
        if (obtain.length) item.obtain = obtain;
        else delete item.obtain;
        const recipe = craftRecipes.get(hash);
        if (recipe && recipe.length) item.recipe = recipe;
      }
      done += 1;
      if (done % 150 === 0) {
        writeData(data);
        console.log("  progresso " + done + "/" + list.length + " (salvo)");
      } else if (done % 50 === 0) {
        console.log("  progresso " + done + "/" + list.length);
      }
    } catch (error) {
      failed += 1;
      if (failed <= 10) console.error("  FALHA " + item.name + ": " + error.message);
    }
  }

  writeData(data);
  console.log("\nConcluído: " + done + " processados, " + skipped + " sem rota, " + failed + " falhas.");
  console.log("Arquivo: " + DATA_FILE);
}

main().catch((error) => {
  console.error("Falha:", error);
  process.exitCode = 1;
});