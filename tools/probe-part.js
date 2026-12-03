"use strict";
const fs = require("fs");
const path = require("path");
const CACHE = path.join(process.env.TEMP || "C:\\Users\\Arthur\\AppData\\Local\\Temp", "opencode", "kiranico-cache");
function text(v){return String(v==null?"":v).replace(/<br\s*\/?>/gi," ").replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim();}
const f=path.join(CACHE,"pt_BR_monsters_2mnT3_paolumu.html");
const h=fs.readFileSync(f,"utf8");
console.log("len",h.length);
// find part break table
const idx=h.indexOf("Part Break");
console.log("Part Break idx",idx);
if(idx>=0) console.log(h.slice(idx,idx+2000).replace(/\s+/g," "));
// find headers
const headers=[...h.matchAll(/<h6 class="element-header">([\s\S]*?)<\/h6>/g)].map(m=>text(m[1]));
console.log("headers",headers);