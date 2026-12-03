// src/monster-detail.ts
// Monster detail page logic

import {
  getItemById,
  escapeHtml,
  getParam,
  itemLink,
  itemLinkByName,
  RANK_LABELS,
  RANK_COLORS
} from './data';

const id = getParam('id') || '';
const item = getItemById(id) || null;

const els = {
  name: document.getElementById('detailName') as HTMLElement | null,
  subtitle: document.getElementById('detailSubtitle') as HTMLElement | null,
  icon: document.getElementById('detailIcon') as HTMLImageElement | null,
  drops: document.getElementById('detailDrops') as HTMLElement | null,
  craft: document.getElementById('detailCraft') as HTMLElement | null
};

if (!item) {
  document.title = 'Monstro não encontrado - MHW Build Planner';
  if (els.name) els.name.textContent = 'Monstro não encontrado';
  if (els.drops) els.drops.innerHTML = '<strong>Partes Quebráveis</strong><p>Não foi possível encontrar este monstro no catálogo.</p>';
  if (els.craft) els.craft.innerHTML = '';
} else {
  document.title = `${item.name} - MHW Build Planner`;
  if (els.name) els.name.textContent = item.name;
  if (els.subtitle) els.subtitle.textContent = item.subtitle || '';
  if (els.icon && item.icon) {
    els.icon.src = item.icon;
    els.icon.hidden = false;
  }

  // PARTES QUEBRÁVEIS por rank
  const partBreaksByRank = (item as any).partBreaksByRank || null;
  const partBreaksFlat = (item as any).partBreaks || [];
  let dropsHtml = `<strong>Partes Quebráveis (por rank)</strong>`;
  
  if (partBreaksByRank) {
    let anyPart = false;
    for (const rank of ['low', 'high', 'master'] as const) {
      const list = partBreaksByRank[rank] || [];
      if (!list.length) continue;
      anyPart = true;
      dropsHtml += `<p style="margin-top:8px;"><span style="color:${RANK_COLORS[rank]};">▸ Rank ${RANK_LABELS[rank]}:</span></p>`;
      dropsHtml += `<p style="font-size:0.8rem;color:#8899aa;margin-bottom:4px;">Quebre (ou corte) a parte para aumentar a chance destes materiais.</p>`;
      dropsHtml += `<div class="monster-parts-list">`;
      for (const pb of list) {
        const isCut = pb.action === 'Cortar';
        const badge = isCut ? '✂ Cortar' : '🔨 Quebrar';
        const badgeClass = isCut ? 'monster-part-item-badge-cut' : 'monster-part-item-badge';
        const rewards = (pb.rewards || []).map((r: any) =>
          `<div class="monster-part-reward">` +
            `<span class="monster-part-reward-name">${itemLinkByName(r.name)}</span>` +
            `<span class="monster-part-reward-pct">${r.pct}%</span>` +
          `</div>`
        ).join('');
        dropsHtml += `<div class="monster-part-item">` +
          `<div class="monster-part-item-head">` +
            `<span class="monster-part-item-name">${escapeHtml(pb.part)}</span>` +
            `<span class="${badgeClass}">${badge}</span>` +
          `</div>` +
          `<div class="monster-part-rewards">${rewards}</div>` +
        `</div>`;
      }
      dropsHtml += `</div>`;
    }
    if (!anyPart) dropsHtml += `<p style="font-size:0.82rem;color:#8899aa;">Dados de partes não disponíveis para este monstro.</p>`;
  } else if (partBreaksFlat.length) {
    dropsHtml += `<p style="font-size:0.82rem;color:#8899aa;margin-bottom:8px;">Quebrar (ou cortar) a parte do monstro aumenta a porcentagem de obter estes materiais.</p>`;
    dropsHtml += `<div class="monster-parts-list">`;
    for (const pb of partBreaksFlat) {
      const isCut = pb.action === 'Cortar';
      const badge = isCut ? '✂ Cortar' : '🔨 Quebrar';
      const badgeClass = isCut ? 'monster-part-item-badge-cut' : 'monster-part-item-badge';
      const rewards = (pb.rewards || []).map((r: any) =>
        `<div class="monster-part-reward">` +
          `<span class="monster-part-reward-name">${itemLinkByName(r.name)}</span>` +
          `<span class="monster-part-reward-pct">${r.pct}%</span>` +
        `</div>`
      ).join('');
      dropsHtml += `<div class="monster-part-item">` +
        `<div class="monster-part-item-head">` +
          `<span class="monster-part-item-name">${escapeHtml(pb.part)}</span>` +
          `<span class="${badgeClass}">${badge}</span>` +
        `</div>` +
        `<div class="monster-part-rewards">${rewards}</div>` +
      `</div>`;
    }
    dropsHtml += `</div>`;
  } else {
    dropsHtml += `<p style="font-size:0.82rem;color:#8899aa;">Dados de partes não disponíveis para este monstro.</p>`;
  }

  // TALHAS por rank
  const carvesByRank = (item as any).carvesByRank || null;
  if (carvesByRank) {
    dropsHtml += `<p style="margin-top:14px;"><span style="color:#e0a35a;">▸ Talhas (por rank):</span></p>`;
    let anyCarve = false;
    for (const rank of ['low', 'high', 'master'] as const) {
      const list = carvesByRank[rank] || [];
      if (!list.length) continue;
      anyCarve = true;
      dropsHtml += `<p style="margin-top:8px;"><span style="color:${RANK_COLORS[rank]};">▸ Rank ${RANK_LABELS[rank]}:</span></p>`;
      dropsHtml += `<div class="monster-carves-list">`;
      for (const cv of list) {
        const rewards = (cv.rewards || []).map((r: any) =>
          `<div class="monster-part-reward">` +
            `<span class="monster-part-reward-name">${itemLinkByName(r.name)}</span>` +
            `<span class="monster-part-reward-pct">${r.pct}%</span>` +
          `</div>`
        ).join('');
        dropsHtml += `<div class="monster-carve-item">` +
          `<div class="monster-carve-source">${escapeHtml(cv.source || 'Talha')}</div>` +
          `<div class="monster-part-rewards">${rewards}</div>` +
        `</div>`;
      }
      dropsHtml += `</div>`;
    }
    if (!anyCarve) dropsHtml += `<p style="font-size:0.82rem;color:#8899aa;">Dados de talhas não disponíveis para este monstro.</p>`;
  }

  if (els.drops) els.drops.innerHTML = dropsHtml;

  // CRIÁVEIS
  const weapons = (item as any).craftWeapons || [];
  const armor = (item as any).craftArmor || [];
  let craftHtml = `<strong>Criáveis</strong>`;

  craftHtml += `<p style="margin-top:8px;"><strong>Armas (${weapons.length}):</strong></p>`;
  if (weapons.length) {
    craftHtml += `<ul>${weapons.map((w: any) => `<li>${itemLink(w.id, w.name)}</li>`).join('')}</ul>`;
  } else {
    craftHtml += `<p style="color:#888;">Nenhuma arma cadastrada.</p>`;
  }

  craftHtml += `<p style="margin-top:10px;"><strong>Armaduras (${armor.length}):</strong></p>`;
  if (armor.length) {
    craftHtml += `<ul>${armor.map((a: any) => `<li>${itemLink(a.id, a.name)}</li>`).join('')}</ul>`;
  } else {
    craftHtml += `<p style="color:#888;">Nenhuma armadura cadastrada.</p>`;
  }

  if (els.craft) els.craft.innerHTML = craftHtml;
}