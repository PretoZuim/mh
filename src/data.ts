// src/data.ts
// Data loading and utility functions

import type { CatalogData, Item } from './types';

declare global {
  interface Window {
    CATALOG_DATA: CatalogData;
  }
}

let _catalogData: CatalogData | null = null;
let _items: Item[] = [];
let _itemById: Map<string, Item> = new Map();
let _itemByName: Map<string, Item> = new Map();
let _monsterByName: Map<string, Item> = new Map();
let _droppedByMap: Map<string, DroppedByEntry[]> = new Map();

export interface DroppedByEntry {
  monster: string;
  monsterId: string;
  rank: 'low' | 'high' | 'master';
  method: string;
}

function initData(): void {
  if (_catalogData) return;
  
  _catalogData = window.CATALOG_DATA;
  _items = Array.isArray(_catalogData.items) ? _catalogData.items : [];
  
  _itemById = new Map(_items.map((i) => [i.id, i]));
  
  _itemByName = new Map();
  for (const it of _items) {
    if (!_itemByName.has(it.name)) _itemByName.set(it.name, it);
  }
  
  _monsterByName = new Map(
    _items.filter((i) => i.category === 'monsters').map((i) => [i.name, i])
  );
  
  buildDroppedByMap();
}

function buildDroppedByMap(): void {
  _droppedByMap = new Map();
  
  function addDrop(targetId: string, entry: DroppedByEntry): void {
    let arr = _droppedByMap.get(targetId);
    if (!arr) { arr = []; _droppedByMap.set(targetId, arr); }
    const exists = arr.some((e) =>
      e.monster === entry.monster && e.rank === entry.rank && e.method === entry.method);
    if (!exists) arr.push(entry);
  }
  
  function cleanItemName(name: string): string {
    return String(name || '').replace(/\s+x\d+$/i, '').trim();
  }
  
  const itemByName = new Map();
  for (const it of getAllItems()) {
    if (!itemByName.has(it.name)) itemByName.set(it.name, it);
  }
  
  for (const m of getAllItems()) {
    if (m.category !== 'monsters') continue;
    
    const carves = (m as any).carvesByRank || {};
    for (const rank of ['low', 'high', 'master'] as const) {
      for (const cv of carves[rank] || []) {
        for (const r of cv.rewards || []) {
          const target = itemByName.get(cleanItemName(r.name));
          if (!target) continue;
          addDrop(target.id, { monster: m.name, monsterId: m.id, rank, method: cv.source || 'Talha' });
        }
      }
    }
    
    const partBreaks = (m as any).partBreaksByRank || {};
    for (const rank of ['low', 'high', 'master'] as const) {
      for (const pb of partBreaks[rank] || []) {
        for (const r of pb.rewards || []) {
          const target = itemByName.get(cleanItemName(r.name));
          if (!target) continue;
          const method = (pb.action || 'Quebrar') + ' ' + (pb.part || 'parte');
          addDrop(target.id, { monster: m.name, monsterId: m.id, rank, method });
        }
      }
    }
  }
}

export function getCatalogData(): CatalogData {
  initData();
  return _catalogData!;
}

export function getAllItems(): Item[] {
  initData();
  return _items;
}

export function getItemById(id: string): Item | undefined {
  initData();
  return _itemById.get(id);
}

export function getItemByName(name: string): Item | undefined {
  initData();
  return _itemByName.get(name);
}

export function getMonsterByName(name: string): Item | undefined {
  initData();
  return _monsterByName.get(name);
}

export function getItemsByCategory(category: string): Item[] {
  initData();
  return _items.filter((i) => i.category === category);
}

export function getDroppedBy(itemId: string): DroppedByEntry[] {
  initData();
  return _droppedByMap.get(itemId) || [];
}

export function escapeHtml(value: string): string {
  return String(value).replace(/[&<>"']/g, (char) => {
    const map: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return map[char];
  });
}

export function getParam(name: string): string | null {
  const url = new URL(window.location.href);
  return url.searchParams.get(name);
}

export function itemLink(itemId: string, label?: string): string {
  const item = getItemById(itemId);
  const text = escapeHtml(label || (item ? item.name : itemId));
  if (!item) return `<span class="item-link-plain">${text}</span>`;
  const href = item.category === 'monsters'
    ? `monster-detail.html?id=${encodeURIComponent(itemId)}`
    : `items.html?id=${encodeURIComponent(itemId)}`;
  return `<a href="${href}" class="item-link">${text}</a>`;
}

export function itemLinkByName(name: string, label?: string): string {
  const item = getItemByName(name);
  if (!item) return `<span class="item-link-plain">${escapeHtml(label || name)}</span>`;
  return itemLink(item.id, label || name);
}

export function nameLink(name: string): string {
  const it = getItemByName(name);
  return it ? itemLink(it.id, name) : `<span class="req-name">${escapeHtml(name)}</span>`;
}

export const RANK_LABELS = { low: 'Baixo', high: 'Alto', master: 'Mestre' };
export const RANK_COLORS = { low: '#e0a35a', high: '#b58cff', master: '#c77dff' };
export const RANKS = ['low', 'high', 'master'] as const;

export function rankClass(rank: string): string {
  const r = String(rank || '').toLowerCase();
  if (r.includes('mestre')) return 'rank-master';
  if (r.includes('+')) return 'rank-high';
  if (r.includes('-')) return 'rank-low';
  return 'rank-geral';
}