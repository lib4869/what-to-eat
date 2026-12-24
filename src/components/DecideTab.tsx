import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { FilterState, FoodItem } from '../types';
import {
  BUDGET_OPTIONS,
  MEAL_TIME_OPTIONS,
  MODE_OPTIONS,
  TASTE_OPTIONS,
} from '../types';
import { pickWeightedRandom, triggerHaptic } from '../utils/storage';
import { SlotSpinner } from './SlotSpinner';
import {
  BanIcon,
  CheckIcon,
  ChevronDownIcon,
  RefreshIcon,
  StarIcon,
} from './Icons';

interface DecideTabProps {
  foods: FoodItem[];
  filters: FilterState;
  onFiltersChange: (next: FilterState) => void;
  onResetFilters: () => void;
  recent3DayIds: Set<string>;
  excludedTodayIds: string[];
  onExcludeToday: (foodId: string) => void;
  onClearTodayExclusions: () => void;
  onConfirmEat: (food: FoodItem) => void;
  onJumpToMenu: () => void;
  showToast: (msg: string) => void;
}

const MAX_REROLLS = 2;
const REEL_LENGTH = 26;
const TARGET_INDEX = 22;

interface FilterRowProps<T extends string> {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (val: T) => void;
}

function FilterRow<T extends string>({
  label,
  options,
  value,
  onChange,
}: FilterRowProps<T>) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-[11px] font-bold text-[#9C846E] w-7 shrink-0">
        {label}
      </span>
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 flex-1">
        {options.map((opt) => {
          const active = value === opt;
          return (
            <button
              key={opt}
              type="button"
              onClick={() => onChange(opt)}
              className={`shrink-0 px-2.5 py-1 rounded-full text-[12px] font-semibold transition-all btn-press cursor-pointer border ${
                active
                  ? 'bg-[#FF6B35] text-white border-[#FF6B35] shadow-[0_3px_10px_-3px_rgba(255,107,53,0.55)]'
                  : 'bg-white text-[#6D5A49] border-[#EFE1D2] hover:bg-[#FFF5EA]'
              }`}
            >
              {opt}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export const DecideTab: React.FC<DecideTabProps> = ({
  foods,
  filters,
  onFiltersChange,
  onResetFilters,
  recent3DayIds,
  excludedTodayIds,
  onExcludeToday,
  onClearTodayExclusions,
  onConfirmEat,
  onJumpToMenu,
  showToast,
}) => {
  const [reelItems, setReelItems] = useState<FoodItem[]>([]);
  const [targetIndex, setTargetIndex] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [currentResult, setCurrentResult] = useState<FoodItem | null>(null);
  const [rerollsLeft, setRerollsLeft] = useState(MAX_REROLLS);
  const [confettiKey, setConfettiKey] = useState(0);
  const [showPool, setShowPool] = useState(false);

  const spinTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (spinTimerRef.current !== null) {
        window.clearTimeout(spinTimerRef.current);
      }
    };
  }, []);

  const enabledFoods = useMemo(() => foods.filter((f) => f.enabled), [foods]);

  // Match base criteria before exclusion/recent toggles
  const matchedByTags = useMemo(() => {
    return enabledFoods.filter((food) => {
      if (
        filters.mealTime !== '不限' &&
        !food.mealTimes.includes(filters.mealTime)
      ) {
        return false;
      }
      if (filters.mode !== '不限' && !food.modes.includes(filters.mode)) {
        return false;
      }
      if (filters.budget !== '不限' && food.budget !== filters.budget) {
        return false;
      }
      if (filters.taste !== '不限' && food.taste !== filters.taste) {
        return false;
      }
      return true;
    });
  }, [enabledFoods, filters.mealTime, filters.mode, filters.budget, filters.taste]);

  const skippedRecentCount = useMemo(() => {
    return matchedByTags.filter((f) => recent3DayIds.has(f.id)).length;
  }, [matchedByTags, recent3DayIds]);

  const candidates = useMemo(() => {
    const excludedSet = new Set(excludedTodayIds);
    return matchedByTags.filter((food) => {
      if (excludedSet.has(food.id)) return false;
      if (filters.skipRecent3Days && recent3DayIds.has(food.id)) return false;
      return true;
    });
  }, [matchedByTags, excludedTodayIds, filters.skipRecent3Days, recent3DayIds]);

  const totalWeight = useMemo(
    () => candidates.reduce((acc, item) => acc + item.weight, 0),
    [candidates]
  );

  // If current result gets filtered out or deleted, clear result state
  useEffect(() => {
    if (
      !isSpinning &&
      currentResult &&
      !candidates.some((c) => c.id === currentResult.id)
    ) {
      setCurrentResult(null);
      setRerollsLeft(MAX_REROLLS);
    }
  }, [candidates, currentResult, isSpinning]);

  const startSpin = (isReroll: boolean) => {
    if (isSpinning || candidates.length === 0) return;
    if (isReroll && rerollsLeft <= 0) return;

    triggerHaptic(30);

    const nextWinner = pickWeightedRandom(
      candidates,
      isReroll && currentResult ? currentResult.id : undefined
    );

    // Build reel strip filled with weighted previews and place winner at TARGET_INDEX
    const strip: FoodItem[] = [];
    for (let i = 0; i < REEL_LENGTH; i++) {
      if (i === TARGET_INDEX) {
        strip.push(nextWinner);
      } else {
        strip.push(pickWeightedRandom(candidates));
      }
    }

    // Start from index 0 cleanly before triggering CSS transition to TARGET_INDEX
    setIsSpinning(false);
    setTargetIndex(0);
    setReelItems(strip);
    setCurrentResult(null);

    if (isReroll) {
      setRerollsLeft((prev) => Math.max(0, prev - 1));
    } else {
      setRerollsLeft(MAX_REROLLS);
    }

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setIsSpinning(true);
        setTargetIndex(TARGET_INDEX);
      });
    });

    if (spinTimerRef.current !== null) {
      window.clearTimeout(spinTimerRef.current);
    }

    spinTimerRef.current = window.setTimeout(() => {
      setIsSpinning(false);
      setCurrentResult(nextWinner);
      setConfettiKey((k) => k + 1);
      triggerHaptic([18, 36, 18]);
    }, 2300);
  };

  const handleConfirm = () => {
    if (!currentResult) return;
    triggerHaptic(35);
    onConfirmEat(currentResult);
    setCurrentResult(null);
    setRerollsLeft(MAX_REROLLS);
    setReelItems([]);
    setTargetIndex(0);
  };

  const handleExclude = () => {
    if (!currentResult) return;
    const excludedFood = currentResult;
    triggerHaptic(20);
    onExcludeToday(excludedFood.id);
    showToast(`今天不再抽「${excludedFood.name}」啦`);
    setCurrentResult(null);
    setRerollsLeft(MAX_REROLLS);
    setReelItems([]);
    setTargetIndex(0);
  };

  const hasActiveFilters =
    filters.mealTime !== '不限' ||
    filters.mode !== '不限' ||
    filters.budget !== '不限' ||
    filters.taste !== '不限' ||
    filters.skipRecent3Days;

  const hasResult = Boolean(currentResult) && !isSpinning;

  return (
    <div className="px-4 pb-6 space-y-3.5">
      {/* Header */}
      <header className="pt-safe flex items-center justify-between gap-2">
        <div>
          <h1 className="text-[22px] font-black tracking-tight text-[#2B2118] flex items-center gap-1.5">
            <span>今天吃什么</span>
            <span className="text-[20px]">🍽️</span>
          </h1>
          <p className="text-[12px] text-[#8E7966] mt-0.5">
            纠结星人的暖心干饭摇号机
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowPool((v) => !v)}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white border border-[#F1E3D3] text-[12px] font-semibold text-[#6D5A49] shadow-2xs btn-press cursor-pointer"
        >
          <span>
            候选 <span className="text-[#FF6B35] font-bold">{candidates.length}</span>
          </span>
          <ChevronDownIcon
            className={`w-3.5 h-3.5 transition-transform ${showPool ? 'rotate-180' : ''}`}
          />
        </button>
      </header>

      {/* Expandable candidate odds preview */}
      {showPool && candidates.length > 0 && (
        <div className="rounded-[20px] bg-white border border-[#F1E3D3] p-3 animate-pop-in">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[12px] font-bold text-[#5A4738]">
              当前加权候选池（{candidates.length}道）
            </span>
            <button
              type="button"
              onClick={onJumpToMenu}
              className="text-[11px] font-semibold text-[#FF6B35] cursor-pointer"
            >
              去调整权重 →
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
            {candidates.map((item) => {
              const pct = Math.max(
                1,
                Math.round((item.weight / totalWeight) * 100)
              );
              return (
                <span
                  key={item.id}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-[#FFF7EE] border border-[#F3E4D4] text-[11px] text-[#5B4837]"
                >
                  <span>{item.emoji}</span>
                  <span className="font-medium">{item.name}</span>
                  <span className="inline-flex text-[#FF9F1C]">
                    <StarIcon filled className="w-3 h-3" />
                  </span>
                  <span className="text-[#9E8772]">{item.weight}</span>
                  <span className="text-[#E8531E] font-semibold">{pct}%</span>
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Filter capsule panel */}
      <section className="rounded-[24px] bg-white/90 border border-[#F1E3D3] p-3 space-y-2 shadow-[0_6px_22px_-16px_rgba(120,70,30,0.2)]">
        <FilterRow
          label="时段"
          options={MEAL_TIME_OPTIONS}
          value={filters.mealTime}
          onChange={(mealTime) => onFiltersChange({ ...filters, mealTime })}
        />
        <FilterRow
          label="方式"
          options={MODE_OPTIONS}
          value={filters.mode}
          onChange={(mode) => onFiltersChange({ ...filters, mode })}
        />
        <FilterRow
          label="预算"
          options={BUDGET_OPTIONS}
          value={filters.budget}
          onChange={(budget) => onFiltersChange({ ...filters, budget })}
        />
        <FilterRow
          label="口味"
          options={TASTE_OPTIONS}
          value={filters.taste}
          onChange={(taste) => onFiltersChange({ ...filters, taste })}
        />

        {/* Divider + skip recent 3 days toggle */}
        <div className="pt-2 border-t border-[#F5EAE0] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[12px] font-semibold text-[#4B3B2D] truncate">
              跳过最近3天吃过的
            </span>
            {skippedRecentCount > 0 && (
              <span
                className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full shrink-0 ${
                  filters.skipRecent3Days
                    ? 'bg-[#FFEBE0] text-[#E8531E]'
                    : 'bg-[#F5ECE2] text-[#8E7966]'
                }`}
              >
                {filters.skipRecent3Days
                  ? `已避开${skippedRecentCount}道`
                  : `近期吃过${skippedRecentCount}道`}
              </span>
            )}
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={filters.skipRecent3Days}
            aria-label="跳过最近3天吃过的"
            onClick={() =>
              onFiltersChange({
                ...filters,
                skipRecent3Days: !filters.skipRecent3Days,
              })
            }
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 ${
              filters.skipRecent3Days ? 'bg-[#FF6B35]' : 'bg-[#E3D5C5]'
            }`}
          >
            <span
              className={`inline-block h-4.5 w-4.5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                filters.skipRecent3Days ? 'translate-x-[22px]' : 'translate-x-[3px]'
              }`}
            />
          </button>
        </div>

        {/* Excluded today banner */}
        {excludedTodayIds.length > 0 && (
          <div className="flex items-center justify-between rounded-xl bg-[#FFF6EB] px-2.5 py-1.5 text-[11px] text-[#8B6F56]">
            <span>今天已临时排除 {excludedTodayIds.length} 道选项</span>
            <button
              type="button"
              onClick={onClearTodayExclusions}
              className="font-bold text-[#FF6B35] cursor-pointer"
            >
              全部恢复
            </button>
          </div>
        )}
      </section>

      {/* Main area: Either empty state or SlotSpinner */}
      {candidates.length === 0 ? (
        <div className="rounded-[28px] bg-white border border-[#F1E3D3] shadow-[0_14px_38px_-16px_rgba(255,107,53,0.18)] px-5 py-9 text-center space-y-3">
          <div className="text-[46px] leading-none">🤔</div>
          <div className="text-[17px] font-bold text-[#2B2118]">
            哎呀，没有找到符合条件的菜
          </div>
          <p className="text-[13px] text-[#8E7966] leading-relaxed">
            {enabledFoods.length === 0
              ? '菜单里还没有启用的菜品，快去「我的菜单」开启几道吧'
              : excludedTodayIds.length > 0 && matchedByTags.length > 0
                ? '匹配到的菜都被你今天排除或近3天吃过啦'
                : '当前筛选条件太严格了，换个组合试试吧'}
          </p>
          <div className="flex items-center justify-center gap-2.5 pt-2 flex-wrap">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="px-5 py-2.5 rounded-2xl bg-[#FF6B35] text-white font-bold text-[14px] shadow-[0_6px_16px_-6px_rgba(255,107,53,0.6)] btn-press cursor-pointer"
              >
                一键重置筛选
              </button>
            )}
            {excludedTodayIds.length > 0 && (
              <button
                type="button"
                onClick={onClearTodayExclusions}
                className="px-4 py-2.5 rounded-2xl bg-[#FFF3E6] text-[#E8531E] font-bold text-[14px] btn-press cursor-pointer"
              >
                恢复今日排除
              </button>
            )}
            {enabledFoods.length === 0 && (
              <button
                type="button"
                onClick={onJumpToMenu}
                className="px-5 py-2.5 rounded-2xl bg-[#FF6B35] text-white font-bold text-[14px] btn-press cursor-pointer"
              >
                前往我的菜单
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          <SlotSpinner
            reelItems={reelItems}
            targetIndex={targetIndex}
            isSpinning={isSpinning}
            hasResult={hasResult}
            currentResult={currentResult}
            candidateCount={candidates.length}
            totalWeight={totalWeight}
            confettiKey={confettiKey}
            onSpinClick={() => startSpin(false)}
            disabled={isSpinning || candidates.length === 0}
          />

          {/* Action Buttons */}
          {!hasResult ? (
            <div className="pt-1">
              <button
                type="button"
                disabled={isSpinning}
                onClick={() => startSpin(false)}
                className="w-full py-4 rounded-[22px] bg-gradient-to-r from-[#FF6B35] to-[#FF8547] text-white text-[18px] font-black tracking-wide shadow-[0_12px_26px_-8px_rgba(255,107,53,0.65)] disabled:opacity-75 btn-press cursor-pointer flex items-center justify-center gap-2"
              >
                <span>{isSpinning ? '开摇中…' : '开摇！'}</span>
                {!isSpinning && <span className="text-[19px]">🎲</span>}
              </button>
            </div>
          ) : (
            <div className="space-y-2.5 pt-1 animate-pop-in">
              <button
                type="button"
                onClick={handleConfirm}
                className="w-full py-3.5 rounded-[20px] bg-gradient-to-r from-[#FF6B35] to-[#FF8547] text-white text-[17px] font-black shadow-[0_10px_22px_-8px_rgba(255,107,53,0.65)] btn-press cursor-pointer flex items-center justify-center gap-1.5"
              >
                <CheckIcon className="w-5 h-5" />
                <span>就它了！</span>
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={rerollsLeft <= 0 || candidates.length <= 1}
                  onClick={() => startSpin(true)}
                  className="py-3 px-2.5 rounded-[18px] bg-white border border-[#FFD6BF] text-[#E8531E] text-[13px] font-bold btn-press cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed flex items-center justify-center gap-1"
                >
                  <RefreshIcon className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    再换一次（剩{rerollsLeft}次）
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleExclude}
                  className="py-3 px-2.5 rounded-[18px] bg-[#FFF4E8] border border-[#F0DEC9] text-[#7A6350] text-[13px] font-bold btn-press cursor-pointer flex items-center justify-center gap-1"
                >
                  <BanIcon className="w-4 h-4 shrink-0" />
                  <span>今天排除它</span>
                </button>
              </div>
              <p className="text-center text-[11px] text-[#A28B76]">
                本轮最多可再换 {MAX_REROLLS} 次 · 当前剩余 {rerollsLeft} 次
                {rerollsLeft === 0 ? '，就吃这个吧！' : ''}
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
};
