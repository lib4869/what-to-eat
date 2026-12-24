import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  FilterState,
  FoodItem,
  HistoryRecord,
  TabKey,
  WeightLevel,
} from './types';
import {
  DEFAULT_FILTERS,
  generateId,
  getRecent3DayFoodIds,
  loadFilters,
  loadFoods,
  loadHistory,
  loadTodayExclusions,
  saveFilters,
  saveFoods,
  saveHistory,
  saveTodayExclusions,
} from './utils/storage';
import { DecideTab } from './components/DecideTab';
import { MenuTab } from './components/MenuTab';
import { HistoryTab } from './components/HistoryTab';
import { DiceIcon, HistoryIcon, MenuBookIcon } from './components/Icons';

const TABS: Array<{
  key: TabKey;
  label: string;
  Icon: React.FC<{ className?: string }>;
}> = [
  { key: 'decide', label: '帮我决定', Icon: DiceIcon },
  { key: 'menu', label: '我的菜单', Icon: MenuBookIcon },
  { key: 'history', label: '干饭记录', Icon: HistoryIcon },
];

export function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('decide');
  const [foods, setFoods] = useState<FoodItem[]>(() => loadFoods());
  const [history, setHistory] = useState<HistoryRecord[]>(() => loadHistory());
  const [filters, setFilters] = useState<FilterState>(() => loadFilters());
  const [excludedTodayIds, setExcludedTodayIds] = useState<string[]>(() =>
    loadTodayExclusions()
  );
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    saveFoods(foods);
  }, [foods]);

  useEffect(() => {
    saveHistory(history);
  }, [history]);

  useEffect(() => {
    saveFilters(filters);
  }, [filters]);

  useEffect(() => {
    saveTodayExclusions(excludedTodayIds);
  }, [excludedTodayIds]);

  const showToast = useCallback((text: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), text });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2200);
  }, []);

  const recent3DayIds = useMemo(
    () => getRecent3DayFoodIds(history),
    [history]
  );

  const handleConfirmEat = useCallback(
    (food: FoodItem) => {
      const record: HistoryRecord = {
        id: generateId('rec'),
        foodId: food.id,
        foodName: food.name,
        emoji: food.emoji,
        budget: food.budget,
        taste: food.taste,
        timestamp: Date.now(),
      };
      setHistory((prev) => [record, ...prev]);
      showToast(`🎉 已记录「${food.name}」，开开心心干饭去！`);
    },
    [showToast]
  );

  const handleExcludeToday = useCallback((foodId: string) => {
    setExcludedTodayIds((prev) =>
      prev.includes(foodId) ? prev : [...prev, foodId]
    );
  }, []);

  const handleClearTodayExclusions = useCallback(() => {
    setExcludedTodayIds([]);
    showToast('已恢复今日排除的选项');
  }, [showToast]);

  const handleResetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
    showToast('已重置全部筛选条件');
  }, [showToast]);

  const handleAddFood = useCallback((item: FoodItem) => {
    setFoods((prev) => [item, ...prev]);
  }, []);

  const handleUpdateFood = useCallback((item: FoodItem) => {
    setFoods((prev) => prev.map((f) => (f.id === item.id ? item : f)));
  }, []);

  const handleDeleteFood = useCallback((id: string) => {
    setFoods((prev) => prev.filter((f) => f.id !== id));
    setExcludedTodayIds((prev) => prev.filter((x) => x !== id));
  }, []);

  const handleToggleFood = useCallback((id: string) => {
    setFoods((prev) =>
      prev.map((f) => (f.id === id ? { ...f, enabled: !f.enabled } : f))
    );
  }, []);

  const handleCycleWeight = useCallback((id: string, weight: WeightLevel) => {
    setFoods((prev) =>
      prev.map((f) => (f.id === id ? { ...f, weight } : f))
    );
  }, []);

  const handleImportFoods = useCallback((items: FoodItem[]) => {
    setFoods(items);
    setExcludedTodayIds([]);
  }, []);

  const handleDeleteRecord = useCallback((id: string) => {
    setHistory((prev) => prev.filter((r) => r.id !== id));
  }, []);

  return (
    <div className="h-full w-full flex justify-center bg-[#F6EDE2] sm:py-4 overflow-hidden">
      {/* Mobile portrait container */}
      <div className="relative w-full max-w-[440px] h-full sm:max-h-[880px] sm:rounded-[34px] sm:border sm:border-[#EEDEC9] sm:shadow-[0_24px_60px_-24px_rgba(90,50,20,0.28)] bg-[#FFFBF5] flex flex-col overflow-hidden">
        {/* Scrollable page body */}
        <main
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          {activeTab === 'decide' && (
            <DecideTab
              foods={foods}
              filters={filters}
              onFiltersChange={setFilters}
              onResetFilters={handleResetFilters}
              recent3DayIds={recent3DayIds}
              excludedTodayIds={excludedTodayIds}
              onExcludeToday={handleExcludeToday}
              onClearTodayExclusions={handleClearTodayExclusions}
              onConfirmEat={handleConfirmEat}
              onJumpToMenu={() => setActiveTab('menu')}
              showToast={showToast}
            />
          )}

          {activeTab === 'menu' && (
            <MenuTab
              foods={foods}
              onAddFood={handleAddFood}
              onUpdateFood={handleUpdateFood}
              onDeleteFood={handleDeleteFood}
              onToggleFood={handleToggleFood}
              onCycleWeight={handleCycleWeight}
              onImportFoods={handleImportFoods}
              showToast={showToast}
            />
          )}

          {activeTab === 'history' && (
            <HistoryTab
              history={history}
              recent3DayIds={recent3DayIds}
              onDeleteRecord={handleDeleteRecord}
              onJumpToDecide={() => setActiveTab('decide')}
              showToast={showToast}
            />
          )}
        </main>

        {/* Bottom Tab Bar (safe-area aware) */}
        <nav
          aria-label="主导航"
          className="shrink-0 bg-white/95 backdrop-blur-md border-t border-[#F1E3D3] px-3 pt-2 pb-safe flex items-center justify-around shadow-[0_-6px_22px_-16px_rgba(120,70,30,0.25)]"
        >
          {TABS.map(({ key, label, Icon }) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`flex-1 flex flex-col items-center justify-center gap-0.5 py-1 rounded-2xl transition-all btn-press cursor-pointer ${
                  active ? 'text-[#FF6B35]' : 'text-[#9A846E]'
                }`}
              >
                <div
                  className={`px-4 py-1 rounded-full transition-colors ${
                    active ? 'bg-[#FFEBE0]' : 'bg-transparent'
                  }`}
                >
                  <Icon className="w-[22px] h-[22px]" />
                </div>
                <span
                  className={`text-[11px] leading-tight ${
                    active ? 'font-extrabold' : 'font-semibold'
                  }`}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Floating Toast */}
        {toast && (
          <div
            key={toast.id}
            role="status"
            className="fixed sm:absolute top-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-[#2B2118]/92 text-[#FFFBF5] text-[13px] font-bold shadow-lg whitespace-nowrap animate-toast-in pointer-events-none"
          >
            {toast.text}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
