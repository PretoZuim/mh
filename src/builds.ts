// src/builds.ts
// Ready builds page logic - tab-based UI

import { getAllItems, getItemById, escapeHtml, itemLink } from './data';

const WEAPON_TYPES = [
  'great-sword', 'long-sword', 'sword-and-shield', 'dual-blades', 'hammer',
  'hunting-horn', 'lance', 'gunlance', 'switch-axe', 'charge-blade',
  'insect-glaive', 'light-bowgun', 'heavy-bowgun', 'bow'
];

const WEAPON_TYPE_LABELS: Record<string, string> = {
  'great-sword': 'Espadão',
  'long-sword': 'Espada Longa',
  'sword-and-shield': 'Espada e Escudo',
  'dual-blades': 'Lâminas Duplas',
  'hammer': 'Martelo',
  'hunting-horn': 'Corneta de Caça',
  'lance': 'Lança',
  'gunlance': 'Lança de Disparo',
  'switch-axe': 'Machado Troca',
  'charge-blade': 'Machado de Carga',
  'insect-glaive': 'Glaive de Inseto',
  'light-bowgun': 'Arco Leve',
  'heavy-bowgun': 'Arco Pesado',
  'bow': 'Arco'
};

const els = {
  weaponTabs: document.getElementById('weaponTabs') as HTMLElement | null,
  weaponInfo: document.getElementById('weaponInfo') as HTMLElement | null,
  weaponInfoName: document.getElementById('weaponInfoName') as HTMLElement | null,
  weaponInfoDesc: document.getElementById('weaponInfoDesc') as HTMLElement | null,
  buildDetail: document.getElementById('buildDetail') as HTMLElement | null,
  buildDetailName: document.getElementById('buildDetailName') as HTMLElement | null,
  buildParts: document.getElementById('buildParts') as HTMLElement | null,
};

let selectedWeaponType: string | null = null;
let allWeaponsOfType: any[] = [];

function init(): void {
  renderWeaponTabs();
  setupEventListeners();
}

function renderWeaponTabs(): void {
  if (!els.weaponTabs) return;
  
  els.weaponTabs.innerHTML = WEAPON_TYPES.map(wt => `
    <button class="weapon-tab" data-weapon-type="${wt}" role="tab" aria-selected="false">
      <div class="weapon-icon">
        <img src="/img/weapons/${wtToIconFile(wt)}" alt="${WEAPON_TYPE_LABELS[wt]}" loading="lazy">
      </div>
      <span class="weapon-tab-name">${WEAPON_TYPE_LABELS[wt]}</span>
    </button>
  `).join('');
}

function wtToIconFile(wt: string): string {
  const map: Record<string, string> = {
    'great-sword': 'Great_Sword_Icon_White.webp',
    'long-sword': 'Long_Sword_Icon_White.webp',
    'sword-and-shield': 'Sword_and_Shield_Icon_White.webp',
    'dual-blades': 'Dual_Blades_Icon_White.webp',
    'hammer': 'Hammer_Icon_White.webp',
    'hunting-horn': 'Hunting_Horn_Icon_White.webp',
    'lance': 'Lance_Icon_White.webp',
    'gunlance': 'Gunlance_Icon_White.webp',
    'switch-axe': 'Switch_Axe_Icon_White.webp',
    'charge-blade': 'Charge_Blade_Icon_White.webp',
    'insect-glaive': 'Insect_Glaive_Icon_White.webp',
    'light-bowgun': 'Light_Bowgun_Icon_White.webp',
    'heavy-bowgun': 'Heavy_Bowgun_Icon_White.webp',
    'bow': 'Bow_Icon_White.webp',
  };
  return map[wt] || 'Great_Sword_Icon_White.webp';
}

function setupEventListeners(): void {
  if (!els.weaponTabs) return;
  
  // Weapon tab click
  els.weaponTabs.addEventListener('click', (e) => {
    const tab = (e.target as HTMLElement).closest('.weapon-tab') as HTMLButtonElement;
    if (!tab) return;
    
    const type = tab.dataset.weaponType;
    if (!type) return;
    
    selectWeaponType(type);
  });
  
  // Weapon tab hover for info panel
  els.weaponTabs.addEventListener('mouseover', (e) => {
    const tab = (e.target as HTMLElement).closest('.weapon-tab') as HTMLButtonElement;
    if (!tab) return;
    
    const type = tab.dataset.weaponType;
    if (!type) return;
    
    showWeaponTypeInfo(type);
  });
  
  els.weaponTabs.addEventListener('mouseout', () => {
    if (!selectedWeaponType) {
      resetWeaponInfo();
    } else {
      showWeaponTypeInfo(selectedWeaponType);
    }
  });
}

function selectWeaponType(type: string): void {
  selectedWeaponType = type;
  
  // Update active tab
  if (els.weaponTabs) {
    els.weaponTabs.querySelectorAll('.weapon-tab').forEach(t => {
      t.classList.remove('is-selected', 'is-active');
      t.setAttribute('aria-selected', 'false');
    });
    const activeTab = els.weaponTabs.querySelector(`[data-weapon-type="${type}"]`);
    activeTab?.classList.add('is-selected', 'is-active');
    activeTab?.setAttribute('aria-selected', 'true');
  }
  
  // Show weapons of this type
  renderWeaponsOfType(type);
  
  // Update info panel
  showWeaponTypeInfo(type);
  
  // Hide build detail
  if (els.buildDetail) els.buildDetail.hidden = true;
}

function showWeaponTypeInfo(type: string): void {
  if (!els.weaponInfo || !els.weaponInfoName || !els.weaponInfoDesc) return;
  
  els.weaponInfo.classList.add('is-active');
  els.weaponInfoName.textContent = WEAPON_TYPE_LABELS[type];
  
  const weapons = allWeaponsOfType;
  const hasCraftData = weapons.some(w => hasCraft(w));
  
  if (weapons.length === 0) {
    els.weaponInfoDesc.textContent = 'Nenhuma arma cadastrada para este tipo.';
  } else if (hasCraftData) {
    const withCraft = weapons.filter(w => hasCraft(w)).length;
    els.weaponInfoDesc.textContent = `${withCraft} arma(s) com dados de materiais. Clique para ver detalhes.`;
  } else {
    els.weaponInfoDesc.textContent = `${weapons.length} arma(s) listadas. Dados de materiais indisponíveis para este tipo.`;
  }
}

function hasCraft(weapon: any): boolean {
  const craft = weapon.craft || {};
  const weaponReq = craft.weapon || [];
  const armorReq = craft.armor || [];
  return (weaponReq.length > 0) || (armorReq.length > 0);
}

function resetWeaponInfo(): void {
  if (!els.weaponInfo || !els.weaponInfoName || !els.weaponInfoDesc) return;
  
  els.weaponInfo.classList.remove('is-active');
  els.weaponInfoName.textContent = 'Escolha uma arma';
  els.weaponInfoDesc.textContent = 'Passe o mouse sobre a imagem de uma arma (ou toque nela) para ver a descrição.';
}

function renderWeaponsOfType(type: string): void {
  if (!els.weaponTabs) return;
  
  const weapons = getAllItems().filter(i => i.category === 'weapons' && i.subcategory === type);
  allWeaponsOfType = weapons;
  
  // Show all weapons, but mark which have craft data
  els.weaponTabs.innerHTML = weapons.map(w => {
    const hasData = hasCraft(w);
    const isBuild = w.id.startsWith('x-9000');
    return `
    <button class="weapon-tab weapon-item-tab ${hasData ? 'has-craft' : ''} ${isBuild ? 'is-build' : ''}" 
            data-weapon-id="${w.id}" 
            role="tab" 
            aria-selected="false"
            ${!hasData ? 'title="Sem dados de materiais disponíveis"' : ''}>
      <div class="weapon-icon">
        ${w.icon ? `<img src="${escapeHtml(w.icon)}" alt="${escapeHtml(w.name)}" loading="lazy">` : `<img src="/img/weapons/${wtToIconFile(type)}" alt="${escapeHtml(w.name)}" loading="lazy">`}
        ${!hasData ? '<span class="no-data-badge">?</span>' : ''}
      </div>
      <span class="weapon-tab-name">${escapeHtml(w.name)}</span>
      ${isBuild ? '<span class="build-badge">Build</span>' : ''}
    </button>
  `}).join('') + `
    <button class="weapon-tab back-tab" data-back="true" role="button">
      <div class="weapon-icon">↩</div>
      <span class="weapon-tab-name">Voltar</span>
    </button>
  `;
  
  // Add click listeners for weapon items
  els.weaponTabs.querySelectorAll('.weapon-item-tab').forEach(tab => {
    tab.addEventListener('click', (e) => {
      const t = e.currentTarget as HTMLElement;
      const weaponId = t.dataset.weaponId;
      if (weaponId) selectWeapon(weaponId);
    });
  });
  
  // Back button
  const backTab = els.weaponTabs.querySelector('.back-tab');
  backTab?.addEventListener('click', () => {
    renderWeaponTabs();
    setupEventListeners();
    resetWeaponInfo();
    if (els.buildDetail) els.buildDetail.hidden = true;
    selectedWeaponType = null;
    allWeaponsOfType = [];
  });
}

function selectWeapon(weaponId: string): void {
  const weapon = getItemById(weaponId);
  
  if (!weapon) return;
  
  // Update active weapon tab
  if (els.weaponTabs) {
    els.weaponTabs.querySelectorAll('.weapon-item-tab').forEach(t => {
      t.classList.remove('is-selected');
      t.setAttribute('aria-selected', 'false');
    });
    const activeTab = els.weaponTabs.querySelector(`[data-weapon-id="${weaponId}"]`);
    activeTab?.classList.add('is-selected');
    activeTab?.setAttribute('aria-selected', 'true');
  }
  
  // Show build detail
  if (els.buildDetail) els.buildDetail.hidden = false;
  if (els.buildDetailName) els.buildDetailName.textContent = weapon.name;
  
  // Render materials
  renderBuildMaterials(weapon);
}

function renderBuildMaterials(weapon: any): void {
  if (!els.buildParts) return;
  
  const craft = weapon.craft || {};
  const weaponReq = craft.weapon || [];
  const armorReq = craft.armor || [];
  
  const reqs = [...weaponReq, ...armorReq];
  if (!reqs.length) { 
    els.buildParts.innerHTML = `
      <div class="build-parts-empty">
        <p class="empty">Esta arma não tem requisitos de materiais cadastrados.</p>
        <p class="hint">Os dados de craft para esta arma não estão disponíveis no catálogo atual.</p>
      </div>
    `; 
    return; 
  }
  
  // Group by item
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
  els.buildParts.innerHTML = html;
}

// Init
init();