// src/items.ts
// Catalog page logic

import {
  getAllItems,
  getItemById,
  getItemByName,
  getMonsterByName,
  getDroppedBy,
  escapeHtml,
  getParam,
  itemLink,
  nameLink,
  rankClass
} from './data';
import type { Item } from './types';

interface Category {
  id: string;
  label: string;
  blurb: string;
}

const CATEGORIES: Category[] = [
  { id: 'all', label: 'Tudo', blurb: 'Todos os itens do catálogo em um só lugar.' },
  { id: 'monsters', label: 'Monstros', blurb: 'Criaturas de Monster Hunter: World e Iceborne, com fraquezas, localização, drops e partes quebráveis.' },
  { id: 'weapons', label: 'Armas', blurb: 'Todas as armas dos 14 tipos.' },
  { id: 'armor', label: 'Armaduras', blurb: 'Conjuntos de armadura por raridade.' },
  { id: 'charms', label: 'Amuletos', blurb: 'Amuletos e as habilidades que concedem.' },
  { id: 'decorations', label: 'Decorações', blurb: 'Joias para encaixar em armas e armaduras.' },
  { id: 'skills', label: 'Habilidades', blurb: 'Habilidades de armadura, decoração e conjunto.' },
  { id: 'consumables', label: 'Consumíveis', blurb: 'Itens de cura, buffs, armadilhas e bombas.' },
  { id: 'materials', label: 'Materiais', blurb: 'Materiais para forjar e melhorar equipamentos.' },
  { id: 'gems', label: 'Gemas', blurb: 'Gemas raras obtidas de monstros, para forjar equipamentos de alto nível.' },
  { id: 'special-items', label: 'Itens Especiais', blurb: 'Itens especiais de caçadas, eventos e trocas.' },
  { id: 'ammo', label: 'Munições', blurb: 'Munições e revestimentos para armas de fogo e arcos.' },
  { id: 'room-items', label: 'Itens de Quarto', blurb: 'Móveis e itens de personalização do quarto.' },
  { id: 'tools', label: 'Ferramentas', blurb: 'Mantos e ferramentas especiais para a caçada.' },
  { id: 'kinsects', label: 'Kinsectos', blurb: 'Kinsectos da Glaive Inseto.' },
  { id: 'melodies', label: 'Melodias', blurb: 'Melodias da Corneta de Caça.' },
  { id: 'foods', label: 'Comida', blurb: 'Ingredientes e refeições do Amigato.' },
  { id: 'palico-gear', label: 'Equip. Amigato', blurb: 'Armas e armaduras do Amigato.' },
  { id: 'palico-skills', label: 'Habil. Amigato', blurb: 'Habilidades do Amigato.' },
  { id: 'pendants', label: 'Pêndulos', blurb: 'Pêndulos cosméticos para armas.' },
  { id: 'maps', label: 'Mapas', blurb: 'Locais de caça e regiões das Terras Guiadas.' }
];

const PAGE_SIZE = 200;

function normalize(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

const SEARCH_TEXT = new Map<string, string>();

function buildSearchIndex(): void {
  const items = getAllItems();
  for (const item of items) {
    const text = normalize([
      item.name,
      item.subtitle,
      item.desc,
      item.description,
      ...(item.meta || []),
      ...(item.tags || [])
    ].join(' '));
    SEARCH_TEXT.set(item.id, text);
  }
}

function categoryById(id: string): Category {
  return CATEGORIES.find((c) => c.id === id) || CATEGORIES[0];
}

const state = {
  category: 'monsters',
  query: '',
  page: 1
};

const els = {
  search: document.getElementById('catalogSearch') as HTMLInputElement | null,
  filters: document.getElementById('catalogFilters') as HTMLElement | null,
  title: document.getElementById('catalogTitle') as HTMLElement | null,
  blurb: document.getElementById('catalogBlurb') as HTMLElement | null,
  count: document.getElementById('catalogCount') as HTMLElement | null,
  list: document.getElementById('wikiList') as HTMLElement | null,
  empty: document.getElementById('catalogEmpty') as HTMLElement | null,
  wikiView: document.getElementById('wikiView') as HTMLElement | null,
  itemDetailView: document.getElementById('itemDetailView') as HTMLElement | null,
  detailName: document.getElementById('detailName') as HTMLElement | null,
  detailSubtitle: document.getElementById('detailSubtitle') as HTMLElement | null,
  detailMeta: document.getElementById('detailMeta') as HTMLElement | null,
  detailCraft: document.getElementById('detailCraft') as HTMLElement | null,
  detailDrops: document.getElementById('detailDrops') as HTMLElement | null,
  detailRecipe: document.getElementById('detailRecipe') as HTMLElement | null,
  detailObtain: document.getElementById('detailObtain') as HTMLElement | null,
  detailWeakness: document.getElementById('detailWeakness') as HTMLElement | null,
  detailMonsterDrops: document.getElementById('detailMonsterDrops') as HTMLElement | null
};

function matches(item: any, query: string): boolean {
  if (!query) return true;
  return (SEARCH_TEXT.get(item.id) || '').includes(query);
}

function applyFilters(all: any[]): any[] {
  const query = normalize(state.query.trim());
  return all.filter((item) => (state.category === 'all' || item.category === state.category) && matches(item, query));
}

function renderFilters(): void {
  if (!els.filters) return;
  els.filters.innerHTML = '';
  for (const category of CATEGORIES) {
    const all = getAllItems().filter((item) => item.category === category.id);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'wiki-filter' + (state.category === category.id ? ' is-active' : '');
    button.textContent = `${category.label} (${all.length})`;
    button.addEventListener('click', () => {
      state.category = category.id;
      state.page = 1;
      if (els.search) els.search.value = '';
      renderFilters();
      renderMain();
    });
    els.filters.appendChild(button);
  }
}

function renderMain(append = false): void {
  const category = categoryById(state.category);
  const all = state.category === 'all' ? getAllItems() : getAllItems().filter((item) => item.category === state.category);
  const filtered = applyFilters(all);

  if (els.title) els.title.textContent = state.category === 'all' ? 'Catálogo' : category.label;
  if (els.blurb) els.blurb.textContent = category.blurb || '';
  if (els.count) els.count.textContent = `${filtered.length} de ${all.length} itens`;

  if (!append && els.list) els.list.innerHTML = '';

  const end = Math.min(filtered.length, state.page * PAGE_SIZE);
  const start = append ? Math.min(filtered.length, (state.page - 1) * PAGE_SIZE) : 0;
  for (let index = start; index < end; index++) {
    if (els.list) els.list.appendChild(buildItem(filtered[index]));
  }

  if (els.empty) els.empty.hidden = filtered.length > 0;
}

function buildItem(item: Item): HTMLAnchorElement {
  const card = document.createElement('a');
  card.className = 'wiki-card';
  card.href = item.category === 'monsters'
    ? `monster-detail.html?id=${encodeURIComponent(item.id)}`
    : `items.html?id=${encodeURIComponent(item.id)}`;

  const allTags = item.tags || [];
  const shownTags = allTags.slice(0, 3);
  let tags = shownTags
    .map((tag: string) => `<span class="wiki-card-tag">${escapeHtml(tag)}</span>`)
    .join('');
  if (allTags.length > shownTags.length) {
    tags += `<span class="wiki-card-tag">+${allTags.length - shownTags.length}</span>`;
  }

  card.innerHTML =
    `<div class="wiki-card-icon-wrap">` +
    (item.icon ? `<img class="wiki-card-icon" src="${escapeHtml(item.icon)}" alt="" loading="lazy">` : '') +
    `</div>` +
    `<div class="wiki-card-body">` +
    `<div class="wiki-card-name">${escapeHtml(item.name)}</div>` +
    (item.subtitle ? `<div class="wiki-card-sub">${escapeHtml(item.subtitle)}</div>` : '') +
    (tags ? `<div class="wiki-card-tags">${tags}</div>` : '') +
    `<div class="wiki-card-meta">${(item.meta || []).join(' • ')}</div>` +
    `</div>`;

  return card;
}

function obtainRowsHtml(rows: any[]): string {
  return (rows || []).map((o) => {
    let subject: string;
    if (o.type === 'area' && o.area) {
      subject = `<span class="req-area">${escapeHtml(o.area)}</span>`;
    } else if (o.type === 'feystone' && o.feystone) {
      const fey = getItemByName(o.feystone);
      subject = fey
        ? itemLink(fey.id, o.feystone)
        : `<span class="req-name">${escapeHtml(o.feystone)}</span>`;
    } else {
      const mon = getMonsterByName(o.monster || '');
      subject = mon
        ? itemLink(mon.id, o.monster || '')
        : `<span class="req-name">${escapeHtml(o.monster || '')}</span>`;
    }
    return `<li class="req-item">` +
      (o.rank ? `<span class="rank-chip ${rankClass(o.rank)}">${escapeHtml(o.rank)}</span>` : '') +
      subject +
      (o.method ? `<span class="req-method">${escapeHtml(o.method)}</span>` : '') +
      (o.qty ? `<span class="req-qty">×${o.qty}</span>` : '') +
      (o.chance ? `<span class="req-chance">${escapeHtml(o.chance)}</span>` : '') +
      `</li>`;
  }).join('');
}

function setSection(el: HTMLElement | null, html: string): void {
  if (!el) return;
  if (html) {
    el.innerHTML = html;
    el.hidden = false;
  } else {
    el.innerHTML = '';
    el.hidden = true;
  }
}

function renderItemDetail(item: any): void {
  if (els.wikiView) els.wikiView.hidden = true;
  if (els.itemDetailView) els.itemDetailView.hidden = false;

  if (els.detailName) els.detailName.textContent = item.name;
  if (els.detailSubtitle) els.detailSubtitle.textContent = item.subtitle || '';

  // Materiais: mostrar apenas "Como obter" e "De qual monstro dropa".
  const isMaterial = item.category === 'materials' || item.category === 'gems';
  if (isMaterial) {
    setSection(els.detailMeta, '');
    setSection(els.detailRecipe, '');
    setSection(els.detailCraft, '');
  }

  const meta = item.meta || [];
  let metaHtml = '';
  if (meta.length) {
    metaHtml = `<strong>Detalhes</strong><div class="chip-row">${meta.map((m: string) => `<span class="chip">${escapeHtml(m)}</span>`).join('')}</div>`;
  }
  const desc = item.description || item.desc || '';
  if (desc) {
    metaHtml += (metaHtml ? `<div class="obtain-desc">` : `<strong>Detalhes</strong><div class="obtain-desc">`) +
      escapeHtml(desc) + `</div>`;
  }

  // Legenda para gemas que aumentam chance ao quebrar partes
  const isGemWithPartBreak = isMaterial && /gema|gem/i.test(item.name) &&
    getDroppedBy(item.id).some((d) => /quebrar|cortar/i.test(d.method));
  if (isGemWithPartBreak) {
    metaHtml += (metaHtml ? '' : `<div class="obtain-desc">`) +
      `<p class="gem-legend"><strong>⚠ Dica:</strong> Quebrar a parte indicada (geralmente a Cabeça) aumenta significativamente a chance de obter esta gema.</p>` +
      `</div>`;
  }

  setSection(els.detailMeta, isMaterial ? '' : metaHtml);

  const recipe = item.recipe || [];
  let recipeHtml = '';
  if (recipe.length) {
    recipeHtml = `<strong>Como fabricar</strong>`;
    if (item.cost) recipeHtml += `<div class="recipe-cost">Custo: ${escapeHtml(item.cost)}</div>`;
    recipeHtml += `<ul class="req-list">`;
    for (const r of recipe) {
      recipeHtml += `<li class="req-item">` +
        (r.action ? `<span class="req-action">${escapeHtml(r.action)}</span>` : '') +
        `<span class="req-name">${nameLink(r.name)}</span>` +
        `<span class="req-qty">×${r.qty || 1}</span></li>`;
    }
    recipeHtml += `</ul>`;
  }
  setSection(els.detailRecipe, isMaterial ? '' : recipeHtml);

  const obtain = item.obtain || [];
  let obtainHtml = '';
  let obtainGroups: Record<string, any[]> = {};
  if (obtain.length) {
    const keyOf = (r: any) => {
      const s = String(r || '').toLowerCase();
      if (s.includes('mestre')) return 'master';
      if (s.includes('+')) return 'high';
      if (s.includes('-')) return 'low';
      return 'geral';
    };
    type RankKey = 'low' | 'high' | 'master' | 'geral';
    const labels: Record<RankKey, string> = { low: 'Rank Baixo', high: 'Rank Alto', master: 'Rank Mestre', geral: 'Geral' };
    const rankColors: Record<RankKey, string> = { low: '#e0a35a', high: '#b58cff', master: '#c77dff', geral: '#aeb9c8' };
    obtainGroups = {};
    for (const o of obtain) {
      const k = keyOf(o.rank) as RankKey;
      (obtainGroups[k] = obtainGroups[k] || []).push(o);
    }
    const order = (['low', 'high', 'master', 'geral'] as RankKey[]).filter((k) => obtainGroups[k] && obtainGroups[k].length);
    obtainHtml = `<strong>Como obter</strong>` +
      `<div class="obtain-ranks">`;
    for (const k of order) {
      const color = rankColors[k];
      obtainHtml += `<div class="obtain-rank-section obtain-rank-${k}" style="border-left-color:${color};">` +
        `<div class="obtain-rank-header" style="color:${color};">▸ ${labels[k]}</div>` +
        `<ul class="req-list">${obtainRowsHtml(obtainGroups[k])}</ul>` +
      `</div>`;
    }
    obtainHtml += `</div>`;
  }
  setSection(els.detailObtain, obtainHtml);

  // De qual monstro dropa (por rank)
  const rankLabels = { low: 'Baixo', high: 'Alto', master: 'Mestre' };
  const rankColors = { low: '#e0a35a', high: '#b58cff', master: '#c77dff' };
  const droppedBy = getDroppedBy(item.id);
  let dropHtml = '';
  for (const rank of ['low', 'high', 'master'] as const) {
    const list = droppedBy.filter((d) => d.rank === rank);
    if (!list.length) continue;
    const monsters: { monster: string; monsterId: string }[] = [];
    for (const d of list) {
      if (!monsters.some((x) => x.monster === d.monster)) monsters.push({ monster: d.monster, monsterId: d.monsterId });
    }
    dropHtml += `<div class="drop-rank-block">` +
      `<div class="drop-rank-title" style="color:${rankColors[rank]};">▸ Rank ${rankLabels[rank]}</div>` +
      `<ul class="drop-monster-list">` +
      monsters.map((info) => {
        const mon = getMonsterByName(info.monster);
        const name = mon ? itemLink(mon.id, info.monster) : escapeHtml(info.monster);
        return `<li class="drop-monster-item"><span class="drop-monster-name">${name}</span></li>`;
      }).join('') +
      `</ul></div>`;
  }
  setSection(els.detailDrops, dropHtml ? `<strong>De qual monstro dropa</strong>${dropHtml}` : '');

  const craft = item.craft || {};
  const weaponReq = craft.weapon || [];
  const armorReq = craft.armor || [];
  let craftHtml = '';
  if (weaponReq.length || armorReq.length) {
    craftHtml = `<strong>Usado para craftar</strong>`;
    const buildList = (reqs: any[]) => `<ul class="req-list">${reqs.map((req) => {
      const nm = getItemById(req.item)?.name || req.item;
      return `<li class="req-item"><span class="req-name">${itemLink(req.item, nm)}</span><span class="req-qty">×${req.qty || 1}</span></li>`;
    }).join('')}</ul>`;
    if (weaponReq.length) craftHtml += `<p class="craft-sub">Armas</p>${buildList(weaponReq)}`;
    if (armorReq.length) craftHtml += `<p class="craft-sub">Armaduras</p>${buildList(armorReq)}`;
  }
  setSection(els.detailCraft, isMaterial ? '' : craftHtml);

  // Fraquezas do monstro
  if (item.category === 'monsters' && item.weaknesses) {
    const weak = item.weaknesses;
    let weakHtml = '<strong>Fraquezas</strong>';
    if (weak.elements && weak.elements.length) {
      weakHtml += `<div class="weakness-elements">`;
      for (const el of weak.elements) {
        weakHtml += `<span class="weakness-chip">${escapeHtml(el)}</span>`;
      }
      weakHtml += `</div>`;
    }
    if (weak.ailments && weak.ailments.length) {
      weakHtml += `<div class="weakness-ailments"><strong>Ailments:</strong>`;
      for (const al of weak.ailments) {
        weakHtml += `<span class="weakness-chip">${escapeHtml(al)}</span>`;
      }
      weakHtml += `</div>`;
    }
    setSection(document.getElementById('detailWeakness'), weakHtml);
  } else {
    setSection(document.getElementById('detailWeakness'), '');
  }

  // Carves e Part Breaks diretos do monstro (por rank)
  if (item.category === 'monsters') {
    const carvesByRank = item.carvesByRank || {};
    const partBreaksByRank = item.partBreaksByRank || {};
    const rankLabels = { low: 'Baixo', high: 'Alto', master: 'Mestre' };
    const rankColors = { low: '#e0a35a', high: '#b58cff', master: '#c77dff' };
    let monsterDropHtml = '';
    for (const rank of ['low', 'high', 'master'] as const) {
      const carves = carvesByRank[rank] || [];
      const parts = partBreaksByRank[rank] || [];
      if (!carves.length && !parts.length) continue;
      monsterDropHtml += `<div class="monster-drop-rank" style="border-left-color:${rankColors[rank]};">`;
      monsterDropHtml += `<div class="monster-drop-rank-title" style="color:${rankColors[rank]};">▸ Rank ${rankLabels[rank]}</div>`;
      if (carves.length) {
        monsterDropHtml += `<div class="monster-drop-source"><strong>Talha:</strong></div>`;
        monsterDropHtml += `<ul class="monster-drop-list">`;
        for (const cv of carves) {
          for (const r of cv.rewards || []) {
            const target = getItemByName(r.name);
            const link = target ? itemLink(target.id, r.name) : escapeHtml(r.name);
            monsterDropHtml += `<li class="monster-drop-item">${link} <span class="drop-chance">${r.pct}%</span></li>`;
          }
        }
        monsterDropHtml += `</ul>`;
      }
      if (parts.length) {
        monsterDropHtml += `<div class="monster-drop-source"><strong>Partes quebráveis:</strong></div>`;
        monsterDropHtml += `<ul class="monster-drop-list">`;
        for (const pb of parts) {
          monsterDropHtml += `<li class="monster-drop-part"><strong>${escapeHtml(pb.part)}</strong> (${escapeHtml(pb.action)})<ul>`;
          for (const r of pb.rewards || []) {
            const target = getItemByName(r.name);
            const link = target ? itemLink(target.id, r.name) : escapeHtml(r.name);
            monsterDropHtml += `<li class="monster-drop-item">${link} <span class="drop-chance">${r.pct}%</span></li>`;
          }
          monsterDropHtml += `</ul></li>`;
        }
        monsterDropHtml += `</ul>`;
      }
      monsterDropHtml += `</div>`;
    }
    if (monsterDropHtml) {
      const el = document.getElementById('detailMonsterDrops');
      if (el) {
        el.innerHTML = `<strong>Drops do monstro</strong>${monsterDropHtml}`;
        el.hidden = false;
      }
    }
  }
}

// Back link
const itemId = getParam('id');
const backLink = document.getElementById('backLink') as HTMLAnchorElement | null;
if (backLink && itemId) {
  backLink.textContent = '← Voltar ao catálogo';
  backLink.href = 'items.html';
}

if (itemId) {
  const item = getItemById(itemId);
  if (item) {
    document.title = `${item.name} - MHW Build Planner`;
    renderItemDetail(item);
  } else {
    if (els.wikiView) els.wikiView.hidden = true;
    if (els.itemDetailView) els.itemDetailView.hidden = false;
    if (els.detailName) els.detailName.textContent = 'Item não encontrado';
    if (els.detailMeta) els.detailMeta.textContent = 'Não foi possível encontrar este item no catálogo.';
  }
} else {
  buildSearchIndex();
  renderFilters();
  renderMain();
}

if (els.search) {
  els.search.addEventListener('input', () => {
    state.query = els.search!.value;
    state.page = 1;
    renderMain();
  });
}