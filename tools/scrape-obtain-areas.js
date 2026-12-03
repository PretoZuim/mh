"use strict";

const fs = require("fs");
const path = require("path");

const CACHE = path.join(process.env.TEMP || "C:\\Users\\Arthur\\AppData\\Local\\Temp", "opencode", "kiranico-cache");
const DATA_FILE = path.join(__dirname, "..", "items-data.js");

const ENT = { amp:"&",lt:"<",gt:">",quot:'"',apos:"'",nbsp:" ",aacute:"á",agrave:"à",acirc:"â",atilde:"ã",eacute:"é",ecirc:"ê",iacute:"í",ocirc:"ô",oacute:"ó",otilde:"õ",uacute:"ú",ucirc:"û",ccedil:"ç",Aacute:"Á",Acirc:"Â",Atilde:"Ã",Eacute:"É",Iacute:"Í",Oacute:"Ó",Otilde:"Õ",Uacute:"Ú",ordm:"º",ordf:"ª",deg:"°",hellip:"…",mdash:"—",ndash:"–",ldquo:"“",rdquo:"”",bull:"•",middot:"·" };
function decode(v){return String(v==null?"":v).replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]+);/g,(m,b)=>{if(b[0]==="#"){const h=b[1]&&b[1].toLowerCase()==="x";const c=parseInt(b.slice(h?2:1),h?16:10);return Number.isFinite(c)?String.fromCodePoint(c):m;}return Object.prototype.hasOwnProperty.call(ENT,b)?ENT[b]:m;});}
function text(v){return decode(String(v==null?"":v).replace(/<br\s*\/?>/gi," ").replace(/<[^>]*>/g," ")).replace(/\s+/g," ").trim();}
function ck(r){return r.replace(/[^a-z0-9]+/gi,"_").replace(/^_+|_+$/g,"")+".html";}
function parseQty(s){const m=String(s).match(/x\s*(\d+)/);return m?Number(m[1]):1;}

function headerPositions(html){const p=[];const re=/<h6 class="element-header">([\s\S]*?)<\/h6>/g;let m;while((m=re.exec(html)))p.push({name:text(m[1]),start:m.index,contentStart:re.lastIndex});return p;}
function sectionByPredicate(html,pred){const h=headerPositions(html);const i=h.findIndex(pred);if(i<0)return"";const s=h[i].contentStart;const e=i+1<h.length?h[i+1].start:html.length;return html.slice(s,e);}

function parseObtain(section){
  const out=[];
  for(const row of section.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)){
    const cells=[...row[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)].map(m=>m[1]);
    if(!cells.length)continue;
    const t=cells.map(text);
    if(cells[1]&&/\/pt-BR\/monsters\//.test(cells[1])){
      const mm=cells[1].match(/<span>([\s\S]*?)<\/span>/);
      out.push({type:"monster",rank:t[0],monster:mm?text(mm[1]):"",method:t[2],qty:parseQty(t[3]),chance:t[4]||""});
      continue;
    }
    if(cells[0]&&/\/pt-BR\/quests\//.test(cells[0]))continue;
    if(/^Ranque/.test(t[0])){
      const rank=t[0],area=t[1];
      let method,qty,chance;
      if(cells.length>=7){method=t[4];qty=parseQty(t[5]);chance=t[6];}
      else{method=t[2];qty=parseQty(t[3]);chance=t[4]||"";}
      if(area)out.push({type:"area",rank,area,method,qty,chance});
    }
  }
  return out;
}

function readData(){const raw=fs.readFileSync(DATA_FILE,"utf8");return JSON.parse(raw.slice(raw.indexOf("{"),raw.lastIndexOf("}")+1));}
function writeData(p){const j=JSON.stringify(p).replace(/</g,"\\u003c").replace(/\u2028/g,"\\u2028").replace(/\u2029/g,"\\u2029");fs.writeFileSync(DATA_FILE,"window.CATALOG_DATA = "+j+";\n","utf8");}

const data=readData();
const maps=new Map();
for(const file of ["pt_BR_items.html","pt_BR_items_type_1.html","pt_BR_items_type_2.html","pt_BR_items_type_3.html","pt_BR_items_type_5.html"]){
  const f=path.join(CACHE,file);if(!fs.existsSync(f))continue;
  const html=fs.readFileSync(f,"utf8");
  for(const m of html.matchAll(/href="(\/pt-BR\/items\/[^"]+)"/g)){const p=m[1].split("/");if(p[3])maps.set(p[3],m[1]);}
}

const targets=data.items.filter(i=>i.category==="materials");
let done=0,withArea=0,failed=0;
for(const item of targets){
  const hash=item.id.replace(/^i-/,"");
  const route=maps.get(hash);
  if(!route){failed++;continue;}
  const cf=path.join(CACHE,ck(route));
  if(!fs.existsSync(cf)){failed++;continue;}
  const html=fs.readFileSync(cf,"utf8");
  const obtain=parseObtain(sectionByPredicate(html,h=>/^Where to find\b/.test(h.name)));
  if(obtain.length){item.obtain=obtain;done++;if(obtain.some(o=>o.type==="area"))withArea++;}
  else delete item.obtain;
}
writeData(data);
console.log("Materiais atualizados:",done,"| com área:",withArea,"| sem rota/cache:",failed);