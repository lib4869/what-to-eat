export type MealTime = '早餐' | '午餐' | '晚餐' | '夜宵';
export type DiningMode = '外卖' | '堂食';
export type BudgetTier = '¥20内' | '¥20-40' | '犒劳一下';
export type TasteType = '清淡' | '重口辣' | '有汤水';
export type WeightLevel = 1 | 2 | 3;

export interface FoodItem {
  id: string;
  name: string;
  emoji: string;
  mealTimes: MealTime[];
  modes: DiningMode[];
  budget: BudgetTier;
  taste: TasteType;
  weight: WeightLevel;
  enabled: boolean;
  note?: string;
}

export interface HistoryRecord {
  id: string;
  foodId: string;
  foodName: string;
  emoji: string;
  budget: BudgetTier;
  taste: TasteType;
  timestamp: number; // Unix ms
}

export interface FilterState {
  mealTime: '不限' | MealTime;
  mode: '不限' | DiningMode;
  budget: '不限' | BudgetTier;
  taste: '不限' | TasteType;
  skipRecent3Days: boolean;
}

export interface DailyExclusion {
  date: string; // YYYY-MM-DD
  ids: string[];
}

export type TabKey = 'decide' | 'menu' | 'history';

export const MEAL_TIME_OPTIONS: Array<'不限' | MealTime> = [
  '不限',
  '早餐',
  '午餐',
  '晚餐',
  '夜宵',
];

export const MODE_OPTIONS: Array<'不限' | DiningMode> = ['不限', '外卖', '堂食'];

export const BUDGET_OPTIONS: Array<'不限' | BudgetTier> = [
  '不限',
  '¥20内',
  '¥20-40',
  '犒劳一下',
];

export const TASTE_OPTIONS: Array<'不限' | TasteType> = [
  '不限',
  '清淡',
  '重口辣',
  '有汤水',
];
