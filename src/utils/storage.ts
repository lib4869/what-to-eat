import type {
  BudgetTier,
  DailyExclusion,
  DiningMode,
  FilterState,
  FoodItem,
  HistoryRecord,
  MealTime,
  TasteType,
  WeightLevel,
} from '../types';
import { PRESET_FOODS } from '../data/presetFoods';

const STORAGE_KEYS = {
  FOODS: 'what_to_eat_foods_v1',
  HISTORY: 'what_to_eat_history_v1',
  EXCLUDED: 'what_to_eat_excluded_v1',
  FILTERS: 'what_to_eat_filters_v1',
};

export const DEFAULT_FILTERS: FilterState = {
  mealTime: '不限',
  mode: '不限',
  budget: '不限',
  taste: '不限',
  skipRecent3Days: false,
};

export function getTodayDateStr(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getStartOfWeekTimestamp(now = new Date()): number {
  const d = new Date(now);
  const day = d.getDay(); // 0=Sun, 1=Mon
  const diff = day === 0 ? 6 : day - 1;
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - diff);
  return d.getTime();
}

export function getRecent3DaysThreshold(now = new Date()): number {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - 2); // today, yesterday, 2 days ago = 3 calendar days
  return d.getTime();
}

export function formatRecordDateGroup(timestamp: number): string {
  const now = new Date();
  const target = new Date(timestamp);
  const todayStr = getTodayDateStr(now);
  const targetStr = getTodayDateStr(target);

  if (targetStr === todayStr) return '今天';

  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (targetStr === getTodayDateStr(yesterday)) return '昨天';

  const weekDays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  return `${target.getMonth() + 1}月${target.getDate()}日 ${weekDays[target.getDay()]}`;
}

export function formatTime(timestamp: number): string {
  const d = new Date(timestamp);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function loadFoods(): FoodItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.FOODS);
    if (!raw) return PRESET_FOODS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    return PRESET_FOODS;
  } catch {
    return PRESET_FOODS;
  }
}

export function saveFoods(foods: FoodItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.FOODS, JSON.stringify(foods));
  } catch {
    // ignore quota errors
  }
}

export function loadHistory(): HistoryRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.HISTORY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveHistory(records: HistoryRecord[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(records));
  } catch {
    // ignore
  }
}

export function loadTodayExclusions(): string[] {
  const today = getTodayDateStr();
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.EXCLUDED);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as DailyExclusion;
    if (parsed && parsed.date === today && Array.isArray(parsed.ids)) {
      return parsed.ids;
    }
    return [];
  } catch {
    return [];
  }
}

export function saveTodayExclusions(ids: string[]): void {
  const payload: DailyExclusion = {
    date: getTodayDateStr(),
    ids,
  };
  try {
    localStorage.setItem(STORAGE_KEYS.EXCLUDED, JSON.stringify(payload));
  } catch {
    // ignore
  }
}

export function loadFilters(): FilterState {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.FILTERS);
    if (!raw) return DEFAULT_FILTERS;
    const parsed = JSON.parse(raw) as Partial<FilterState>;
    return {
      ...DEFAULT_FILTERS,
      ...parsed,
    };
  } catch {
    return DEFAULT_FILTERS;
  }
}

export function saveFilters(filters: FilterState): void {
  try {
    localStorage.setItem(STORAGE_KEYS.FILTERS, JSON.stringify(filters));
  } catch {
    // ignore
  }
}

export function getRecent3DayFoodIds(history: HistoryRecord[]): Set<string> {
  const threshold = getRecent3DaysThreshold();
  const ids = new Set<string>();
  for (const r of history) {
    if (r.timestamp >= threshold) {
      ids.add(r.foodId);
    }
  }
  return ids;
}

export function pickWeightedRandom(
  items: FoodItem[],
  avoidId?: string
): FoodItem {
  if (items.length === 1) return items[0];
  const pool =
    avoidId && items.some((i) => i.id !== avoidId)
      ? items.filter((i) => i.id !== avoidId)
      : items;

  const totalWeight = pool.reduce((sum, item) => sum + item.weight, 0);
  let rand = Math.random() * totalWeight;
  for (const item of pool) {
    rand -= item.weight;
    if (rand <= 0) return item;
  }
  return pool[pool.length - 1];
}

export function generateId(prefix = 'food'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function triggerHaptic(pattern: number | number[] = 30): void {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // ignore unsupported environments
  }
}

const VALID_MEAL_TIMES: MealTime[] = ['早餐', '午餐', '晚餐', '夜宵'];
const VALID_MODES: DiningMode[] = ['外卖', '堂食'];
const VALID_BUDGETS: BudgetTier[] = ['¥20内', '¥20-40', '犒劳一下'];
const VALID_TASTES: TasteType[] = ['清淡', '重口辣', '有汤水'];

export function validateImportedFoods(raw: unknown): FoodItem[] | null {
  const arr = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object' && Array.isArray((raw as { foods?: unknown }).foods)
      ? (raw as { foods: unknown[] }).foods
      : null;

  if (!arr || arr.length === 0) return null;

  const normalized: FoodItem[] = [];
  for (const item of arr) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const name = typeof obj.name === 'string' ? obj.name.trim() : '';
    if (!name) continue;

    const mealTimes = Array.isArray(obj.mealTimes)
      ? (obj.mealTimes.filter((m) =>
          VALID_MEAL_TIMES.includes(m as MealTime)
        ) as MealTime[])
      : [];
    const modes = Array.isArray(obj.modes)
      ? (obj.modes.filter((m) => VALID_MODES.includes(m as DiningMode)) as DiningMode[])
      : [];
    const budget = VALID_BUDGETS.includes(obj.budget as BudgetTier)
      ? (obj.budget as BudgetTier)
      : '¥20-40';
    const taste = VALID_TASTES.includes(obj.taste as TasteType)
      ? (obj.taste as TasteType)
      : '清淡';
    const weightNum = Number(obj.weight);
    const weight: WeightLevel =
      weightNum === 1 || weightNum === 2 || weightNum === 3 ? weightNum : 2;

    normalized.push({
      id: typeof obj.id === 'string' && obj.id.trim() ? obj.id : generateId('imp'),
      name: name.slice(0, 20),
      emoji: typeof obj.emoji === 'string' && obj.emoji.trim() ? obj.emoji.slice(0, 4) : '🍽️',
      mealTimes: mealTimes.length > 0 ? mealTimes : ['午餐', '晚餐'],
      modes: modes.length > 0 ? modes : ['外卖', '堂食'],
      budget,
      taste,
      weight,
      enabled: typeof obj.enabled === 'boolean' ? obj.enabled : true,
      note: typeof obj.note === 'string' ? obj.note.trim().slice(0, 40) : undefined,
    });
  }

  return normalized.length > 0 ? normalized : null;
}
