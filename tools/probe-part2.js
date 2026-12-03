"use strict";
const fs = require("fs");
const path = require("path");
const CACHE = path.join(process.env.TEMP || "C:\\Users\\Arthur\\AppData\\Local\\Temp", "opencode", "kiranico-cache");
function text(v){return String(v==null?"":v).replace(/<br\s*\/?>/gi," ").replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim();}
function headerPositions(html){const p=[];const re=/<h6 class="element-header">([\s\S]*?)<\/h6>/g;let m;while((m=re.exec(html)))p.push({name:text(m[1]),start:m.index,contentStart:re.lastIndex});return p;}
function sectionByPredicate(html,pred){const h=headerPositions(html);const i=h.findIndex(pred);if(i<0)return"";const s=h[i].contentStart;const e=i+1<h.length?h[i+1].start:html.length;return html.slice(s,e);}
const f=path.join(CACHE,"pt_BR_monsters_2mnT3_paolumu.html");
const h=fs.readFileSync(f,"utf8");
const sec=sectionByPredicate(h,x=>/^Quebrabilidade de Partes\b/.test(x.name));
console.log("SECTION len",sec.length);
console.log(text(sec).slice(0,2000));
// tables
for(const t of sec.match(/<table[\s\S]*?<\/tr>/g)||[]){}