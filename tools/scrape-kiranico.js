"use strict";

const fs = require("fs");
const path = require("path");

const BASE = "https://mhworld.kiranico.com";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36";
const CACHE = path.join(process.env.TEMP || "C:\\Users\\Arthur\\AppData\\Local\\Temp", "opencode", "kiranico-cache");
const OUT = path.join(__dirname, "..", "items-data.js");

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
          "Accept": "text/html,application/xhtml+xml"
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

const WEAPON_TYPES = [
  { id: 0, key: "great-sword", label: "Espadão" },
  { id: 1, key: "sword-and-shield", label: "Espada e Escudo" },
  { id: 2, key: "dual-blades", label: "Lâminas Duplas" },
  { id: 3, key: "long-sword", label: "Katana" },
  { id: 4, key: "hammer", label: "Martelo" },
  { id: 5, key: "hunting-horn", label: "Corneta de Caça" },
  { id: 6, key: "lance", label: "Lança" },
  { id: 7, key: "gunlance", label: "Lança-Canhão" },
  { id: 8, key: "switch-axe", label: "Machado-Morfo" },
  { id: 9, key: "charge-blade", label: "Lâmina Carregada" },
  { id: 10, key: "insect-glaive", label: "Glaive Inseto" },
  { id: 11, key: "bow", label: "Arco" },
  { id: 12, key: "heavy-bowgun", label: "Besta Pesada" },
  { id: 13, key: "light-bowgun", label: "Besta Leve" }
];

const ELEMENTS = { 1: "Fogo", 2: "Água", 3: "Trovão", 4: "Gelo", 5: "Dragão" };

const ITEM_TYPES = [
  { id: 0, key: "consumables", label: "Consumíveis", desc: "Item de cura ou suporte" },
  { id: 1, key: "materials", label: "Materiais", desc: "Material de forja e melhoria" },
  { id: 2, key: "special-items", label: "Itens Especiais", desc: "Item especial de caçada" },
  { id: 3, key: "ammo", label: "Munições", desc: "Munição ou revestimento" },
  { id: 5, key: "room-items", label: "Itens de Quarto", desc: "Item de personalização do quarto" }
];

const MAPS = [
  ["Floresta Ancestral", "Floresta Ancestral"],
  ["Planalto Coral", "Planalto Coral"],
  ["Ermo Selvagem", "Ermo Selvagem"],
  ["Vale Pútrido", "Vale Pútrido"],
  ["Recesso dos Anciões", "Recesso dos Anciões"],
  ["Grande Ravina", "Grande Ravina"],
  ["Confluência dos Destinos", "Confluência dos Destinos"],
  ["Everstream", "Everstream"],
  ["Cavernas de El Dorado", "Cavernas de El Dorado"],
  ["Arena Especial", "Arena Especial"],
  ["Arena", "Arena"],
  ["Costa Gélida", "Costa Gélida"],
  ["Terras Guiadas", "Terras Guiadas"],
  ["Vale Remoto", "Vale Remoto"]
];

function capitalize(value) {
  const str = String(value || "");
  return str ? str.charAt(0).toUpperCase() + str.slice(1) : str;
}

function slug(value) {
  return text(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function rowsOf(html) {
  return [...String(html).matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)].map((match) => match[1]);
}

function cellsOf(row) {
  return [...String(row).matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)].map((match) => match[1]);
}

function main() {
  const items = [];
  const seen = new Set();
  const signatures = new Set();

  function add(item) {
    if (!item || !item.name || !item.id || /HARDUMMY/i.test(item.name)) return;
    if (seen.has(item.id)) return;
    const signature = [item.category, item.subcategory || "", item.name, (item.meta || []).join("|"), item.desc || ""].join("~");
    if (signatures.has(signature)) return;
    seen.add(item.id);
    signatures.add(signature);
    items.push(item);
  }

  function parseWeapons(html, type) {
    for (const row of rowsOf(html)) {
      const link = row.match(/<a href="\/pt-BR\/weapons\/([^\/"]+)\/[^"]*">([\s\S]*?)<\/a>/);
      if (!link) continue;
      const hash = link[1];
      const name = text(link[2]);
      if (!name) continue;
      const rarity = Number((row.match(/<small>Raridade (\d+)<\/small>/) || [])[1] || 0);
      const attack = row.match(/<ruby>(\d+)<rt>(\d+)<\/rt><\/ruby>/);
      const element = row.match(/element_(\d+)\.png"\s*width="16">\s*([\d]+)/);
      const affinity = row.match(/affinity\.png"\s*width="16">\s*(-?\d+)%/);
      const elderseal = row.match(/elderseal\.png"\s*width="16">\s*([^<]+)/);
      const slots = [...row.matchAll(/slot_size_(\d+)\.png/g)].map((match) => Number(match[1]));
      const elementName = element ? ELEMENTS[Number(element[1])] : "";
      const elementValue = element ? Number(element[2]) : 0;
      const meta = [];
      if (rarity) meta.push("Raridade " + rarity);
      if (attack) meta.push("Ataque " + attack[1]);
      if (elementName && elementValue) meta.push(elementName + " " + elementValue);
      if (affinity) meta.push("Afinidade " + affinity[1] + "%");
      if (elderseal) meta.push("Selo Ancião " + text(elderseal[1]));
      if (slots.length) meta.push("Engastes " + slots.join("/"));
      const tags = ["Arma", type.label];
      if (elementName) tags.push(elementName);
      const parts = [];
      if (attack) parts.push("Ataque " + attack[1]);
      if (elementName && elementValue) parts.push(elementName + " " + elementValue);
      if (affinity) parts.push("Afinidade " + affinity[1] + "%");
      if (slots.length) parts.push("Engastes " + slots.join("/"));
      add({
        id: "w-" + hash,
        category: "weapons",
        subcategory: type.key,
        name,
        subtitle: type.label + (elementName ? " · " + elementName : ""),
        meta,
        tags,
        desc: "Arma do tipo " + type.label + (rarity ? " de raridade " + rarity : "") + (parts.length ? ". " + capitalize(parts.join(", ")) + "." : ".")
      });
    }
  }

  function parseArmor(html, rarity) {
    const start = html.indexOf('id="armor"');
    const end = html.indexOf('id="acce"');
    if (start < 0 || end < 0) return;
    const section = html.slice(start, end);
    const header = /<tr>\s*<td>\s*<div class="d-flex justify-content-between">\s*<span><a href="\/pt-BR\/armorseries\/([^\/"]+)\/[^"]*">([^<]+)<\/a><\/span>\s*<span>Raridade (\d+)<\/span>/g;
    const matches = [...section.matchAll(header)];
    for (let index = 0; index < matches.length; index++) {
      const match = matches[index];
      const block = section.slice(match.index, index + 1 < matches.length ? matches[index + 1].index : section.length);
      const hash = match[1];
      let name = text(match[2]);
      if (/^(do|da|de|dos|das)\b/.test(name)) name = "Armadura " + name;
      const setRarity = Number(match[3] || rarity);
      const tierKey = setRarity <= 4 ? "low" : setRarity <= 8 ? "high" : "master";
      const tierLabel = tierKey === "low" ? "Baixo" : tierKey === "high" ? "Alto" : "Mestre";
      const skills = [];
      for (const cell of block.matchAll(/<td rowspan="\d+">([\s\S]*?)<\/td>/g)) {
        if (!cell[1].includes("/skilltrees/")) continue;
        for (const skill of cell[1].matchAll(/<a href="\/pt-BR\/skilltrees\/[^"]*">([\s\S]*?)<\/a>\s*(\d+)/g)) {
          skills.push({ name: text(skill[1]), level: Number(skill[2]) });
        }
        if (skills.length) break;
      }
      const pieces = [];
      for (const row of rowsOf(block)) {
        const pieceName = row.match(/<span>([^<]+)<\/span>/);
        if (!pieceName) continue;
        const defense = row.match(/<td class="text-center">(\d+)\s*~\s*(\d+)<\/td>/);
        if (!defense) continue;
        const slots = [...row.matchAll(/slot_size_(\d+)\.png/g)].map((slot) => Number(slot[1]));
        pieces.push({ name: text(pieceName[1]), defense: defense[1] + " ~ " + defense[2], slots });
      }
      if (!name || !pieces.length) continue;
      const total = block.match(/<td>Total<\/td>[\s\S]*?<td class="text-center">(\d+)\s*~\s*(\d+)<\/td>/);
      const totalDefense = total ? total[1] + " ~ " + total[2] : "";
      const meta = ["Raridade " + setRarity, pieces.length + " peças"];
      if (totalDefense) meta.push("Defesa " + totalDefense);
      for (const piece of pieces) {
        meta.push(piece.name + " · " + piece.defense + (piece.slots.length ? " · Engastes " + piece.slots.join("/") : ""));
      }
      const skillText = skills.map((skill) => skill.name + " " + skill.level).join(", ");
      add({
        id: "a-" + hash,
        category: "armor",
        subcategory: tierKey,
        name,
        subtitle: "Conjunto " + tierLabel + " · Raridade " + setRarity,
        meta,
        tags: [...new Set(["Conjunto", tierLabel, ...skills.map((skill) => skill.name)])],
        desc: "Conjunto de " + pieces.length + " peças (" + tierLabel + ")." + (skillText ? " Habilidades do conjunto: " + skillText + "." : "") + " Peças: " + pieces.map((piece) => piece.name).join(", ") + "."
      });
    }
  }

  function parseCharms(html) {
    const start = html.indexOf('id="acce"');
    if (start < 0) return;
    const section = html.slice(start);
    let index = 0;
    for (const row of rowsOf(section)) {
      const cells = cellsOf(row);
      if (cells.length < 3) continue;
      const name = text(cells[0]);
      const rarityMatch = text(cells[1]).match(/Raridade (\d+)/);
      const rarity = rarityMatch ? Number(rarityMatch[1]) : 0;
      const skills = [...cells[2].matchAll(/<a href="\/pt-BR\/skilltrees\/[^"]*">([\s\S]*?)<\/a>\s*Nv (\d+)/g)]
        .map((skill) => ({ name: text(skill[1]), level: Number(skill[2]) }));
      const materials = [...(cells[3] || "").matchAll(/<a href="\/pt-BR\/items\/[^"]*">([\s\S]*?)<\/a>\s*x(\d+)/g)]
        .map((material) => ({ name: text(material[1]), qty: Number(material[2]) }));
      if (!name) continue;
      index += 1;
      const meta = [];
      if (rarity) meta.push("Raridade " + rarity);
      for (const skill of skills) meta.push(skill.name + " Nv " + skill.level);
      add({
        id: "c-" + index,
        category: "charms",
        name,
        subtitle: skills.length ? skills.map((skill) => skill.name + " " + skill.level).join(" · ") : "Amuleto",
        meta,
        tags: [...new Set(["Amuleto", ...skills.map((skill) => skill.name)])],
        desc: (skills.length ? "Concede " + skills.map((skill) => skill.name + " Nv " + skill.level).join(", ") + "." : "Amuleto de Monster Hunter: World / Iceborne.") + (materials.length ? " Feito com " + materials.map((material) => material.name + " x" + material.qty).join(", ") + "." : "")
      });
    }
  }

  function parseDecorations(html) {
    for (const row of rowsOf(html)) {
      const link = row.match(/<a href="\/pt-BR\/items\/([^\/"]+)\/[^"]*"><img[^>]*><span>([^<]+)<\/span><\/a>/);
      if (!link) continue;
      const hash = link[1];
      const name = text(link[2]);
      const skills = [...row.matchAll(/<a href="\/pt-BR\/skilltrees\/[^"]*">([\s\S]*?)<\/a>\s*(\d+)/g)]
        .map((skill) => ({ name: text(skill[1]), level: Number(skill[2]) }));
      const slotMatch = name.match(/(\d+)\s*$/);
      const slot = slotMatch ? Number(slotMatch[1]) : 0;
      const meta = [];
      if (slot) meta.push("Slot " + slot);
      for (const skill of skills) meta.push(skill.name + " " + skill.level);
      add({
        id: "d-" + hash,
        category: "decorations",
        name,
        subtitle: "Joia" + (slot ? " de slot " + slot : ""),
        meta,
        tags: [...new Set(["Joia", ...skills.map((skill) => skill.name)])],
        desc: "Joia" + (slot ? " de slot " + slot : "") + (skills.length ? " que concede " + skills.map((skill) => skill.name + " " + skill.level).join(", ") + "." : ".")
      });
    }
  }

  function parseItems(html, type) {
    const regex = /<a href="\/pt-BR\/items\/([^\/"]+)\/[^"]*"><img[^>]*><span>([\s\S]*?)<\/span><\/a>/g;
    for (const match of html.matchAll(regex)) {
      const hash = match[1];
      const name = text(match[2]);
      if (!name) continue;
      add({
        id: "i-" + hash,
        category: type.key,
        name,
        subtitle: type.label,
        meta: ["Categoria " + type.label],
        tags: [type.label],
        desc: type.desc + " de Monster Hunter: World / Iceborne."
      });
    }
  }

  function parseMonsters(html) {
    for (const row of rowsOf(html)) {
      const link = row.match(/<a href="\/pt-BR\/monsters\/([^\/"]+)\/[^"]*">([^<]+)<\/a>/);
      if (!link) continue;
      const hash = link[1];
      const name = text(link[2]);
      if (!name) continue;
      const weaknesses = [...row.matchAll(/element_(\d+)\.png"\s*width="16">\s*(\d+)/g)]
        .map((element) => ({ name: ELEMENTS[Number(element[1])], value: Number(element[2]) }))
        .filter((element) => element.name && element.value > 0);
      add({
        id: "m-" + hash,
        category: "monsters",
        name,
        subtitle: "Monstro",
        meta: weaknesses.map((element) => element.name + " " + element.value),
        tags: [...new Set(weaknesses.map((element) => element.name))],
        desc: "Monstro de Monster Hunter: World / Iceborne." + (weaknesses.length ? " Fraquezas: " + weaknesses.map((element) => element.name + " " + element.value).join(", ") + "." : "")
      });
    }
  }

  function parseSkills(html) {
    let current = null;
    const flush = () => {
      if (!current) return;
      const last = current.levels[current.levels.length - 1];
      add({
        id: "s-" + current.hash,
        category: "skills",
        name: current.name,
        subtitle: "Habilidade",
        meta: ["Nv máx. " + current.maxLevel],
        tags: ["Habilidade"],
        desc: last && last.desc ? "Efeito no nível máximo: " + last.desc : "Habilidade de Monster Hunter: World / Iceborne."
      });
      current = null;
    };
    for (const row of rowsOf(html)) {
      const header = row.match(/<td rowspan="(\d+)"><a href="\/pt-BR\/skilltrees\/([^\/"]+)\/[^"]*">([^<]+)<\/a>/);
      if (header) {
        flush();
        current = { hash: header[2], name: text(header[3]), maxLevel: Number(header[1]), levels: [] };
        continue;
      }
      if (!current) continue;
      const level = row.match(/<td class="nowrap">Nv (\d+)<\/td>\s*<td>([\s\S]*?)<\/td>/);
      if (level) current.levels.push({ level: Number(level[1]), desc: text(level[2]) });
    }
    flush();
  }

  function parseTools(html) {
    let index = 0;
    for (const row of rowsOf(html)) {
      const cells = cellsOf(row);
      if (cells.length < 3) continue;
      const name = text(cells[0]);
      if (!name) continue;
      const slots = [...cells[1].matchAll(/slot_size_(\d+)\.png/g)].map((slot) => Number(slot[1]));
      const desc = text(cells[2]);
      index += 1;
      add({
        id: "t-" + index,
        category: "tools",
        name,
        subtitle: "Ferramenta Especial",
        meta: ["Ferramenta Especial", ...(slots.length ? ["Engastes " + slots.join("/")] : [])],
        tags: ["Ferramenta"],
        desc: desc || "Ferramenta especial de Monster Hunter: World / Iceborne."
      });
    }
  }

  function parseKinsects(html) {
    let lineage = "";
    let index = 0;
    for (const row of rowsOf(html)) {
      const cells = cellsOf(row);
      if (cells.length === 1 && /rowspan=/.test(row)) {
        lineage = text(cells[0]);
        continue;
      }
      if (cells.length < 8) continue;
      const name = text(cells[0]);
      if (!name) continue;
      index += 1;
      add({
        id: "k-" + index,
        category: "kinsects",
        name,
        subtitle: lineage ? "Kinsecto · " + lineage : "Kinsecto",
        meta: ["Ataque " + text(cells[1]), "Pó " + text(cells[2]), "Elemento " + text(cells[3]), "Poder " + text(cells[4]), "Velocidade " + text(cells[5]), "Cura " + text(cells[6])],
        tags: ["Kinsecto", lineage].filter(Boolean),
        desc: "Kinsecto" + (lineage ? " da " + lineage : "") + "."
      });
    }
  }

  function parseMelodies(html) {
    let index = 0;
    for (const row of rowsOf(html)) {
      const cells = cellsOf(row);
      if (cells.length < 5) continue;
      const name = text(cells[0]);
      if (!name) continue;
      index += 1;
      const effects = text(cells[2]);
      const duration = text(cells[3]);
      const boost = text(cells[4]);
      add({
        id: "ml-" + index,
        category: "melodies",
        name,
        subtitle: "Melodia de Corneta",
        meta: [duration ? "Duração " + duration : "", boost ? "Aprimorada " + boost : ""].filter(Boolean),
        tags: ["Melodia"],
        desc: effects || "Melodia de Corneta de Caça."
      });
    }
  }

  function parseFoods(html) {
    let group = "";
    let index = 0;
    for (const row of rowsOf(html)) {
      const cells = cellsOf(row);
      if (cells.length === 1 && /rowspan=/.test(row)) {
        group = text(cells[0]);
        continue;
      }
      if (cells.length < 2) continue;
      const name = text(cells[0]);
      if (!name) continue;
      index += 1;
      add({
        id: "f-" + index,
        category: "foods",
        name,
        subtitle: group ? "Comida · " + group : "Comida",
        meta: group ? ["Grupo " + group] : [],
        tags: ["Comida", group].filter(Boolean),
        desc: text(cells[1]) || "Ingrediente culinário de Monster Hunter: World / Iceborne."
      });
    }
  }

  function parsePalicoGear(html) {
    let rowIndex = 0;
    for (const row of rowsOf(html)) {
      const cells = cellsOf(row);
      if (cells.length < 2) continue;
      const setMatch = cells[0].match(/<div>([^<]+)<\/div>/);
      const set = setMatch ? text(setMatch[1]) : "";
      if (!set) continue;
      rowIndex += 1;
      for (let cellIndex = 1; cellIndex < cells.length; cellIndex++) {
        const pairs = [...cells[cellIndex].matchAll(/<div>\s*([^<]+?)\s*<\/div>\s*<div>([\s\S]*?)<\/div>/g)];
        let nameIndex = 0;
        for (const pair of pairs) {
          const name = text(pair[1]);
          if (!name || /HARDUMMY/i.test(name)) continue;
          const stats = text(pair[2]);
          const meta = ["Conjunto " + set];
          if (cellIndex === 1) {
            const attack = stats.match(/(\d+)\s*\/\s*(\d+)/);
            if (attack) meta.push("Ataque " + attack[1] + "/" + attack[2]);
          } else {
            const defense = stats.match(/^(\d+)/);
            if (defense) meta.push("Defesa " + defense[1]);
          }
          add({
            id: "pg-" + rowIndex + "-" + cellIndex + "-" + nameIndex,
            category: "palico-gear",
            name,
            subtitle: (cellIndex === 1 ? "Arma" : "Armadura") + " de Amigato · " + set,
            meta,
            tags: ["Amigato", set],
            desc: "Equipamento de Amigato do conjunto " + set + "."
          });
          nameIndex += 1;
        }
      }
    }
  }

  function parsePalicoSkills(html) {
    let index = 0;
    for (const row of rowsOf(html)) {
      const cells = cellsOf(row);
      if (cells.length < 3) continue;
      const name = text(cells[0]);
      if (!name) continue;
      index += 1;
      add({
        id: "ps-" + index,
        category: "palico-skills",
        name,
        subtitle: "Habilidade de Amigato",
        meta: text(cells[1]) ? ["Fonte " + text(cells[1])] : [],
        tags: ["Amigato", "Habilidade"],
        desc: text(cells[2]) || "Habilidade de Amigato."
      });
    }
  }

  function parsePendants(html) {
    let index = 0;
    for (const row of rowsOf(html)) {
      const cells = cellsOf(row);
      if (!cells.length) continue;
      const name = text(cells[0]);
      if (!name) continue;
      index += 1;
      add({
        id: "pd-" + index,
        category: "pendants",
        name,
        subtitle: "Pêndulo",
        meta: ["Acessório cosmético"],
        tags: ["Pêndulo"],
        desc: "Pêndulo de Monster Hunter: World / Iceborne."
      });
    }
  }

  function parseMaps() {
    for (const [name] of MAPS) {
      add({
        id: "map-" + slug(name),
        category: "maps",
        name,
        subtitle: "Local",
        meta: ["Área de caça"],
        tags: ["Mapa"],
        desc: name + " é uma área de caça de Monster Hunter: World / Iceborne."
      });
    }
  }

  return (async () => {
    console.log("Buscando armas...");
    for (const type of WEAPON_TYPES) {
      parseWeapons(await getPage("/pt-BR/weapons?type=" + type.id), type);
    }

    console.log("Buscando armaduras...");
    for (let rarity = 1; rarity <= 12; rarity++) {
      parseArmor(await getPage("/pt-BR/armorseries?rarity=" + rarity), rarity);
    }

    console.log("Buscando amuletos...");
    const armorPage = await getPage("/pt-BR/armorseries");
    parseCharms(armorPage);

    console.log("Buscando joias...");
    parseDecorations(await getPage("/pt-BR/decorations"));

    console.log("Buscando itens...");
    for (const type of ITEM_TYPES) {
      parseItems(await getPage(type.id === 0 ? "/pt-BR/items" : "/pt-BR/items?type=" + type.id), type);
    }

    console.log("Buscando monstros...");
    parseMonsters(await getPage("/pt-BR/monsters"));

    console.log("Buscando habilidades...");
    parseSkills(await getPage("/pt-BR/skilltrees"));

    console.log("Buscando ferramentas...");
    parseTools(await getPage("/pt-BR/specialtools"));

    console.log("Buscando kinsectos...");
    parseKinsects(await getPage("/pt-BR/kinsects"));

    console.log("Buscando melodias...");
    parseMelodies(await getPage("/pt-BR/melodies"));

    console.log("Buscando comida...");
    parseFoods(await getPage("/pt-BR/foods"));

    console.log("Buscando equipamento de Amigato...");
    parsePalicoGear(await getPage("/pt-BR/catseries"));

    console.log("Buscando habilidades de Amigato...");
    parsePalicoSkills(await getPage("/pt-BR/catskills"));

    console.log("Buscando pêndulos...");
    parsePendants(await getPage("/pt-BR/pendants"));

    parseMaps();

    const counts = {};
    for (const item of items) counts[item.category] = (counts[item.category] || 0) + 1;

    const payload = {
      source: "Kiranico pt-BR",
      generatedAt: new Date().toISOString(),
      counts,
      items
    };

    const json = JSON.stringify(payload)
      .replace(/</g, "\\u003c")
      .replace(/\u2028/g, "\\u2028")
      .replace(/\u2029/g, "\\u2029");

    await fs.promises.writeFile(OUT, "window.CATALOG_DATA = " + json + ";\n", "utf8");

    console.log("");
    console.log("Categorias:");
    for (const key of Object.keys(counts)) console.log("  " + key.padEnd(16) + counts[key]);
    console.log("TOTAL " + items.length);
    console.log("Arquivo: " + OUT);
    console.log("Amostras:");
    for (const sample of items.filter((item) => ["weapons", "armor", "charms", "decorations", "materials", "monsters", "skills"].includes(item.category)).slice(0, 14)) {
      console.log("  [" + sample.category + "] " + sample.name + " | " + sample.subtitle + " | " + sample.meta.slice(0, 4).join(" · "));
    }
  })();
}

main().catch((error) => {
  console.error("Falha:", error);
  process.exitCode = 1;
});
