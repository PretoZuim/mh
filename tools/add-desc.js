"use strict";

const fs = require("fs");
const path = require("path");

const DATA_FILE = path.join(__dirname, "..", "items-data.js");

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

function esc(s) { return String(s == null ? "" : s); }

function summarizeMaterial(item) {
  const obtain = item.obtain || [];
  const sources = [];
  const seen = new Set();
  for (const o of obtain) {
    let label;
    if (o.type === "area") {
      label = "mapa " + esc(o.area) + (o.method ? " (" + esc(o.method) + ")" : "");
    } else if (o.type === "monster") {
      label = "monstro " + esc(o.monster);
    } else if (o.type === "feystone") {
      label = "pedra fey " + esc(o.feystone);
    } else continue;
    if (seen.has(label)) continue;
    seen.add(label);
    sources.push(label);
    if (sources.length >= 6) break;
  }
  if (!sources.length) return null;
  return "Como obter: " + sources.join(" · ");
}

function summarizeMonster(item) {
  const parts = [];
  const drops = item.dropsByRank && item.dropsByRank.master;
  if (drops && drops.length) {
    const shown = drops.slice(0, 3);
    parts.push("Dropa: " + shown.join(", ") + (drops.length > 3 ? " e + " + (drops.length - 3) : ""));
  }
  const craft = item.craft || {};
  const weap = (craft.weapon || []).map(w => w.name);
  const arm = (craft.armor || []).map(a => a.name);
  if (weap.length) parts.push("Crafta armas: " + weap.slice(0, 3).join(", ") + (weap.length > 3 ? "..." : ""));
  if (arm.length) parts.push("Crafta armaduras: " + arm.slice(0, 3).join(", ") + (arm.length > 3 ? "..." : ""));
  if (!parts.length) return null;
  return parts.join(" · ");
}

async function main() {
  const data = readData();
  let matUpdated = 0, monUpdated = 0, skipped = 0;

  for (const item of data.items) {
    if (item.category === "materials") {
      const summary = summarizeMaterial(item);
      if (summary) {
        item.desc = summary + " · Material de forja e melhoria de Monster Hunter: World / Iceborne.";
        matUpdated++;
      } else if (!summary) skipped++;
    } else if (item.category === "monsters") {
      const existing = item.desc || item.description || "";
      const summary = summarizeMonster(item);
      if (summary && !existing.trim()) {
        item.desc = summary;
        monUpdated++;
      } else if (!summary) skipped++;
    }
  }

  writeData(data);
  console.log("Materiais com desc: " + matUpdated + ", Monstros com desc: " + monUpdated + ", sem fonte: " + skipped);
  console.log("Arquivo: " + DATA_FILE);
}

main().catch((e) => { console.error("Falha:", e); process.exitCode = 1; });
