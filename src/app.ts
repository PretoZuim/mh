// src/app.ts
// Planner page logic

import { getAllItems, getItemById, itemLink } from './data';

const WEAPON_TYPES = [
  'great-sword', 'long-sword', 'sword-and-shield', 'dual-blades', 'hammer',
  'hunting-horn', 'lance', 'gunlance', 'switch-axe', 'charge-blade',
  'insect-glaive', 'light-bowgun', 'heavy-bowgun', 'bow'
];

const els = {
  weaponType: document.getElementById('plannerWeaponType') as HTMLSelectElement | null,
  weapon: document.getElementById('plannerWeapon') as HTMLSelectElement | null,
  weaponSlots: document.getElementById('plannerWeaponSlots') as HTMLElement | null,
  armorSlots: document.querySelectorAll('[data-armor-slot]'),
  decoContainer: document.getElementById('plannerDecos') as HTMLElement | null,
  addDeco: document.getElementById('plannerAddDeco') as HTMLButtonElement | null,
  decoSelect: document.getElementById('plannerDecoSelect') as HTMLSelectElement | null,
  decoList: document.getElementById('plannerDecoList') as HTMLElement | null,
  skills: document.getElementById('plannerSkills') as HTMLElement | null,
  status: document.getElementById('status') as HTMLElement | null
};

interface PlannerState {
  weaponId: string | null;
  weaponSlots: number[];
  armor: Record<string, string | null>;
  decos: string[];
}

const state: PlannerState = {
  weaponId: null,
  weaponSlots: [],
  armor: { head: null, chest: null, arms: null, waist: null, legs: null },
  decos: []
};

function populateWeaponType(): void {
  if (!els.weaponType) return;
  els.weaponType.innerHTML = '<option value="">— Tipo de arma —</option>';
  for (const wt of WEAPON_TYPES) {
    const opt = document.createElement('option');
    opt.value = wt;
    opt.textContent = wt.split('-').map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
    els.weaponType.appendChild(opt);
  }
}

function populateWeapon(): void {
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

function populateDecoSelect(): void {
  if (!els.decoSelect) return;
  const decorations = getAllItems().filter((i) => i.category === 'decorations');
  els.decoSelect.innerHTML = '<option value="">— Decoração —</option>';
  for (const d of decorations) {
    const opt = document.createElement('option');
    opt.value = d.id;
    opt.textContent = d.name;
    els.decoSelect.appendChild(opt);
  }
}

function populateArmorSelect(slot: string, select: HTMLSelectElement): void {
  const armor = getAllItems().filter((i) => i.category === 'armor' && i.subcategory === slot);
  select.innerHTML = '<option value="">— ' + slot[0].toUpperCase() + slot.slice(1) + ' —</option>';
  for (const a of armor) {
    const opt = document.createElement('option');
    opt.value = a.id;
    opt.textContent = a.name;
    select.appendChild(opt);
  }
}

function renderWeaponSlots(): void {
  if (!els.weaponSlots) return;
  const weapon = getItemById(state.weaponId || '');
  const slots = weapon ? (weapon.slots || []) : [];
  state.weaponSlots = slots;
  if (!els.weaponSlots) return;
  els.weaponSlots.innerHTML = slots.length
    ? slots.map((s: number, i: number) => `<div class="slot-badge" data-index="${i}">${s}</div>`).join('')
    : '<span class="slot-empty">Sem slots</span>';
}

function renderDecos(): void {
  if (!els.decoList) return;
  els.decoList.innerHTML = state.decos.map((id, i) => {
    const deco = getItemById(id);
    const name = deco?.name || id;
    return `<div class="deco-item"><span>${itemLink(id, name)}</span><button class="remove" data-index="${i}">×</button></div>`;
  }).join('');
}

function computeSkills(): Record<string, number> {
  const skills: Record<string, number> = {};
  
  // Weapon skills
  const weapon = getItemById(state.weaponId || '');
  if (weapon?.skills) {
    for (const s of weapon.skills) skills[s.name] = (skills[s.name] || 0) + s.level;
  }
  
  // Armor skills
  for (const slot of ['head', 'chest', 'arms', 'waist', 'legs']) {
    const armorId = state.armor[slot];
    const armor = armorId ? getItemById(armorId) : null;
    if (armor?.skills) {
      for (const s of armor.skills) skills[s.name] = (skills[s.name] || 0) + s.level;
    }
  }
  
  // Decoration skills
  for (const decoId of state.decos) {
    const deco = getItemById(decoId);
    if (deco?.skills) {
      for (const s of deco.skills) skills[s.name] = (skills[s.name] || 0) + s.level;
    }
  }
  
  return skills;
}

function renderSkills(): void {
  if (!els.skills) return;
  const skills = computeSkills();
  const sorted = Object.entries(skills).sort((a, b) => b[1] - a[1]);
  els.skills.innerHTML = sorted.length
    ? sorted.map(([name, level]) => `<div class="skill-row"><span class="skill-name">${name}</span><span class="skill-level">${level}</span></div>`).join('')
    : '<p class="empty">Nenhuma habilidade ativa.</p>';
}

function updateStatus(msg: string): void {
  if (els.status) els.status.textContent = msg;
}

// Event listeners
if (els.weaponType) {
  els.weaponType.addEventListener('change', () => {
    populateWeapon();
    state.weaponId = null;
    state.weaponSlots = [];
    renderWeaponSlots();
    renderSkills();
  });
}

if (els.weapon) {
  els.weapon.addEventListener('change', () => {
    state.weaponId = els.weapon!.value;
    renderWeaponSlots();
    renderSkills();
    updateStatus(state.weaponId ? 'Arma selecionada' : '');
  });
}

els.armorSlots.forEach((slotEl) => {
  const slot = slotEl.getAttribute('data-armor-slot');
  if (!slot) return;
  const select = slotEl.querySelector('select') as HTMLSelectElement;
  if (select) {
    populateArmorSelect(slot, select);
    select.addEventListener('change', () => {
      state.armor[slot] = select.value || null;
      renderSkills();
    });
  }
});

if (els.addDeco && els.decoSelect) {
  els.addDeco.addEventListener('click', () => {
    const id = els.decoSelect!.value;
    if (id) {
      state.decos.push(id);
      renderDecos();
      renderSkills();
      if (els.decoSelect) els.decoSelect.value = '';
    }
  });
}

if (els.decoList) {
  els.decoList.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest('button.remove');
    if (btn) {
      const i = parseInt(btn.getAttribute('data-index') || '', 10);
      state.decos.splice(i, 1);
      renderDecos();
      renderSkills();
    }
  });
}

// Init
populateWeaponType();
populateDecoSelect();