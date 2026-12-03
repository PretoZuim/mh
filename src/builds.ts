// src/builds.ts
// Ready builds page logic

import { getAllItems, getItemById, escapeHtml, itemLink } from './data';

const WEAPON_TYPES = [
  'great-sword', 'long-sword', 'sword-and-shield', 'dual-blades', 'hammer',
  'hunting-horn', 'lance', 'gunlance', 'switch-axe', 'charge-blade',
  'insect-glaive', 'light-bowgun', 'heavy-bowgun', 'bow'
];

const els = {
  weaponType: document.getElementById('buildWeaponType') as HTMLSelectElement | null,
  weapon: document.getElementById('buildWeapon') as HTMLSelectElement | null,
  list: document.getElementById('buildList') as HTMLElement | null,
  parts: document.getElementById('buildParts') as HTMLElement | null
};

function populateWeaponTypes(): void {
  if (!els.weaponType) return;
  els.weaponType.innerHTML = '<option value="">— Tipo de arma —</option>';
  for (const wt of WEAPON_TYPES) {
    const opt = document.createElement('option');
    opt.value = wt;
    opt.textContent = wt.split('-').map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
    els.weaponType.appendChild(opt);
  }
}

function populateWeapons(): void {
  if (!els.weapon || !els.weaponType) return;
  const type = els.weaponType.value;
  const weapons = getAllItems().filter((i) => i.category === 'weapons' && i.subcategory === type);
  els.weapon.innerHTML = '<option value="">— Arma —</option>';
  for (const w of weapons) {
    const opt = document.createElement('option');
    opt.value = w.id;
    opt.textContent = w.name;
    els.weapon.appendChild(opt);
  }
}

function renderBuild(weaponId: string): void {
  if (!els.parts) return;
  const weapon = getItemById(weaponId);
  if (!weapon) { els.parts.innerHTML = ''; return; }

  const craft = weapon.craft || {};
  const weaponReq = craft.weapon || [];
  const armorReq = craft.armor || [];

  const reqs = [...weaponReq, ...armorReq];
  if (!reqs.length) { els.parts.innerHTML = '<p class="empty">Esta arma não tem requisitos de materiais.</p>'; return; }

  // Agrupa por item
  const byItem = new Map<string, { item: string; qty: number; sources: string[] }>();
  for (const r of reqs) {
    const key = r.item;
    const existing = byItem.get(key);
    if (existing) {
      existing.qty += r.qty || 1;
      if (r.action) existing.sources.push(r.action);
    } else {
      byItem.set(key, { item: key, qty: r.qty || 1, sources: r.action ? [r.action] : [] });
    }
  }

  let html = '<div class="build-parts-grid">';
  for (const [, info] of byItem) {
    const item = getItemById(info.item);
    const name = item?.name || info.item;
    const sourceIcons = info.sources.length ? `<span class="part-sources">${info.sources.join(', ')}</span>` : '';
    html += `
      <div class="build-part-card">
        ${item?.icon ? `<img class="part-icon" src="${escapeHtml(item.icon)}" alt="" loading="lazy">` : ''}
        <div class="part-info">
          <div class="part-name">${itemLink(info.item, name)}</div>
          <div class="part-qty">×${info.qty} ${sourceIcons}</div>
        </div>
      </div>
    `;
  }
  html += '</div>';
  if (els.parts) els.parts.innerHTML = html;
}

// Event listeners
if (els.weaponType) {
  els.weaponType.addEventListener('change', () => {
    populateWeapons();
    if (els.parts) els.parts.innerHTML = '';
  });
}

if (els.weapon) {
  els.weapon.addEventListener('change', () => {
    renderBuild(els.weapon!.value);
  });
}

// Init
populateWeaponTypes();