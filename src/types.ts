// src/types.ts
// Shared types for MHW Build Planner

export interface Item {
  id: string;
  category: string;
  subcategory?: string;
  name: string;
  subtitle?: string;
  meta?: string[];
  tags?: string[];
  desc?: string;
  description?: string;
  recipe?: RecipeItem[];
  cost?: string;
  icon?: string;
  obtain?: ObtainMethod[];
  craft?: CraftData;
  drops?: string[];
  dropsByRank?: DropsByRank;
  craftWeapons?: CraftRef[];
  craftArmor?: CraftRef[];
  partBreaksByRank?: PartBreaksByRank;
  partBreaks?: PartBreak[];
  carvesByRank?: CarvesByRank;
  parts?: Part[];
  slots?: number[];
  skills?: SkillInfo[];
}

export interface SkillInfo {
  name: string;
  level: number;
}

export interface RecipeItem {
  action: string;
  name: string;
  qty: number;
}

export interface ObtainMethod {
  type: 'monster' | 'area' | 'feystone';
  rank?: string;
  monster?: string;
  method?: string;
  area?: string;
  feystone?: string;
  qty?: number;
  chance?: string;
}

export interface CraftData {
  weapon?: CraftRequirement[];
  armor?: CraftRequirement[];
}

export interface CraftRequirement {
  item: string;
  qty: number;
  action?: string;
}

export interface CraftRef {
  id: string;
  name: string;
}

export interface DropsByRank {
  low: string[];
  high: string[];
  master: string[];
}

export interface PartBreak {
  part: string;
  action: 'Quebrar' | 'Cortar';
  rewards: PartBreakReward[];
}

export interface PartBreakReward {
  name: string;
  pct: number;
}

export interface PartBreaksByRank {
  low: PartBreak[];
  high: PartBreak[];
  master: PartBreak[];
}

export interface CarveSource {
  source: string;
  rewards: CarveReward[];
}

export interface CarveReward {
  name: string;
  pct: number;
}

export interface CarvesByRank {
  low: CarveSource[];
  high: CarveSource[];
  master: CarveSource[];
}

export interface Part {
  name: string;
  drop: string;
}

export interface Monster extends Item {
  category: 'monsters';
  partBreaksByRank: PartBreaksByRank;
  carvesByRank: CarvesByRank;
}

export interface Material extends Item {
  category: 'materials' | 'gems';
  obtain: ObtainMethod[];
}

export interface Weapon extends Item {
  category: 'weapons';
  subcategory: string;
}

export interface Armor extends Item {
  category: 'armor';
}

export interface Decoration extends Item {
  category: 'decorations';
}

export interface Skill extends Item {
  category: 'skills';
}

export interface Charm extends Item {
  category: 'charms';
}

export interface Consumable extends Item {
  category: 'consumables';
}

export interface SpecialItem extends Item {
  category: 'special-items';
}

export interface Ammo extends Item {
  category: 'ammo';
}

export interface RoomItem extends Item {
  category: 'room-items';
}

export interface Tool extends Item {
  category: 'tools';
}

export interface Kinsect extends Item {
  category: 'kinsects';
}

export interface Melody extends Item {
  category: 'melodies';
}

export interface Food extends Item {
  category: 'foods';
}

export interface PalicoGear extends Item {
  category: 'palico-gear';
}

export interface PalicoSkill extends Item {
  category: 'palico-skills';
}

export interface Pendant extends Item {
  category: 'pendants';
}

export interface MapItem extends Item {
  category: 'maps';
}

export type AnyItem = Monster | Material | Weapon | Armor | Decoration | Skill | Charm | Consumable | SpecialItem | Ammo | RoomItem | Tool | Kinsect | Melody | Food | PalicoGear | PalicoSkill | Pendant | MapItem;

export interface CatalogData {
  source: string;
  generatedAt: string;
  counts: Record<string, number>;
  items: Item[];
}

export interface RankColors {
  low: string;
  high: string;
  master: string;
}

export interface RankLabels {
  low: string;
  high: string;
  master: string;
}

export const RANK_LABELS: RankLabels = { low: 'Baixo', high: 'Alto', master: 'Mestre' };
export const RANK_COLORS: RankColors = { low: '#e0a35a', high: '#b58cff', master: '#c77dff' };