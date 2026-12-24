import React, { useMemo, useRef, useState } from 'react';
import type { FoodItem, WeightLevel } from '../types';
import { getTodayDateStr, validateImportedFoods } from '../utils/storage';
import { FoodFormModal } from './FoodFormModal';
import {
  CloseIcon,
  DownloadIcon,
  EditIcon,
  PlusIcon,
  SearchIcon,
  StarIcon,
  TrashIcon,
  UploadIcon,
} from './Icons';

interface MenuTabProps {
  foods: FoodItem[];
  onAddFood: (item: FoodItem) => void;
  onUpdateFood: (item: FoodItem) => void;
  onDeleteFood: (id: string) => void;
  onToggleFood: (id: string) => void;
  onCycleWeight: (id: string, weight: WeightLevel) => void;
  onImportFoods: (items: FoodItem[]) => void;
  showToast: (msg: string) => void;
}

export const MenuTab: React.FC<MenuTabProps> = ({
  foods,
  onAddFood,
  onUpdateFood,
  onDeleteFood,
  onToggleFood,
  onCycleWeight,
  onImportFoods,
  showToast,
}) => {
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<FoodItem | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filteredFoods = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return foods;
    return foods.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.taste.toLowerCase().includes(q) ||
        f.budget.toLowerCase().includes(q) ||
        f.mealTimes.some((m) => m.includes(q)) ||
        f.modes.some((m) => m.includes(q)) ||
        (f.note && f.note.toLowerCase().includes(q))
    );
  }, [foods, query]);

  const enabledCount = useMemo(
    () => foods.filter((f) => f.enabled).length,
    [foods]
  );

  const handleExport = () => {
    const payload = {
      app: '今天吃什么',
      exportedAt: new Date().toISOString(),
      version: 1,
      foods,
    };
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `what-to-eat-menu-${getTodayDateStr()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`已导出 ${foods.length} 道菜品备份`);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const valid = validateImportedFoods(parsed);
      if (!valid) {
        showToast('备份文件格式不正确，请检查后再试');
        return;
      }
      onImportFoods(valid);
      showToast(`成功导入 ${valid.length} 道菜品`);
    } catch {
      showToast('读取 JSON 失败，请确认文件有效');
    }
  };

  const openAdd = () => {
    setEditingItem(null);
    setModalOpen(true);
  };

  const openEdit = (item: FoodItem) => {
    setEditingItem(item);
    setModalOpen(true);
  };

  const handleSave = (item: FoodItem) => {
    if (editingItem) {
      onUpdateFood(item);
      showToast(`已更新「${item.name}」`);
    } else {
      onAddFood(item);
      showToast(`已添加「${item.name}」`);
    }
    setModalOpen(false);
  };

  return (
    <div className="px-4 pb-6 space-y-3">
      {/* Header */}
      <header className="pt-safe flex items-center justify-between gap-2">
        <div>
          <h1 className="text-[22px] font-black tracking-tight text-[#2B2118]">
            我的菜单
          </h1>
          <p className="text-[12px] text-[#8E7966] mt-0.5">
            共 {foods.length} 道 · 已启用{' '}
            <span className="font-bold text-[#FF6B35]">{enabledCount}</span> 道
          </p>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="flex items-center gap-1 px-3.5 py-2 rounded-2xl bg-[#FF6B35] text-white text-[13px] font-bold shadow-[0_6px_14px_-6px_rgba(255,107,53,0.6)] btn-press cursor-pointer"
        >
          <PlusIcon className="w-4 h-4" />
          <span>新增</span>
        </button>
      </header>

      {/* Search + Backup actions */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <SearchIcon className="w-4 h-4 text-[#A9927C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索菜名、口味、时段…"
            className="w-full h-10 pl-9 pr-8 rounded-2xl bg-white border border-[#F1E3D3] text-[13px] text-[#2B2118] outline-none focus:border-[#FF6B35]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#A9927C] cursor-pointer"
              aria-label="清空搜索"
            >
              <CloseIcon className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={handleExport}
          title="导出 JSON 备份"
          className="h-10 px-2.5 rounded-2xl bg-white border border-[#F1E3D3] text-[#6D5A49] text-[12px] font-bold flex items-center gap-1 btn-press cursor-pointer shrink-0"
        >
          <DownloadIcon className="w-4 h-4 text-[#FF6B35]" />
          <span>导出</span>
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          title="导入 JSON 备份"
          className="h-10 px-2.5 rounded-2xl bg-white border border-[#F1E3D3] text-[#6D5A49] text-[12px] font-bold flex items-center gap-1 btn-press cursor-pointer shrink-0"
        >
          <UploadIcon className="w-4 h-4 text-[#FF6B35]" />
          <span>导入</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={handleImportFile}
        />
      </div>

      {/* Menu Cards */}
      {filteredFoods.length === 0 ? (
        <div className="rounded-[24px] bg-white border border-[#F1E3D3] p-8 text-center space-y-2">
          <div className="text-[38px]">🔍</div>
          <p className="text-[14px] font-bold text-[#4B3B2D]">
            没有找到匹配的菜品
          </p>
          <p className="text-[12px] text-[#9A846E]">
            试试换个关键词，或者直接新增一道
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredFoods.map((item) => {
            const isDeleting = confirmDeleteId === item.id;
            return (
              <div
                key={item.id}
                className={`rounded-[20px] border p-3 transition-all ${
                  item.enabled
                    ? 'bg-white border-[#F1E3D3] shadow-[0_4px_14px_-10px_rgba(120,70,30,0.2)]'
                    : 'bg-[#F8F2EC] border-[#EAE0D5] opacity-70'
                }`}
              >
                <div className="flex items-start gap-3">
                  {/* Emoji badge */}
                  <div className="w-11 h-11 rounded-[15px] bg-[#FFF3E6] border border-[#F4E1CD] flex items-center justify-center text-[24px] shrink-0">
                    {item.emoji}
                  </div>

                  {/* Main info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-[15px] font-extrabold text-[#2B2118] truncate">
                        {item.name}
                      </h3>

                      {/* Quick enable/disable toggle */}
                      <button
                        type="button"
                        role="switch"
                        aria-checked={item.enabled}
                        aria-label={`启用${item.name}`}
                        onClick={() => onToggleFood(item.id)}
                        className={`relative inline-flex h-5.5 w-10 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                          item.enabled ? 'bg-[#FF6B35]' : 'bg-[#D8C9B8]'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform ${
                            item.enabled ? 'translate-x-[21px]' : 'translate-x-[3px]'
                          }`}
                        />
                      </button>
                    </div>

                    {/* Tags */}
                    <div className="flex items-center gap-1 flex-wrap mt-1.5">
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[#FFEBE0] text-[#E8531E]">
                        {item.budget}
                      </span>
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-[#FFF4E0] text-[#B86A00]">
                        {item.taste}
                      </span>
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-[#F7F1EB] text-[#7D6956]">
                        {item.mealTimes.join('/')}
                      </span>
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-[#F7F1EB] text-[#7D6956]">
                        {item.modes.join('/')}
                      </span>
                    </div>

                    {/* Weight stars + actions */}
                    <div className="flex items-center justify-between gap-2 mt-2 pt-2 border-t border-[#F7EEE4]">
                      <div className="flex items-center gap-0.5">
                        {([1, 2, 3] as WeightLevel[]).map((lvl) => (
                          <button
                            key={lvl}
                            type="button"
                            onClick={() => onCycleWeight(item.id, lvl)}
                            title={`设为${lvl}星权重`}
                            className="p-0.5 cursor-pointer text-[#FF9F1C] btn-press"
                          >
                            <StarIcon
                              filled={lvl <= item.weight}
                              className={`w-4 h-4 ${
                                lvl <= item.weight
                                  ? 'text-[#FF9F1C]'
                                  : 'text-[#DFD2C4]'
                              }`}
                            />
                          </button>
                        ))}
                        <span className="text-[10px] text-[#9C846E] ml-1">
                          权重×{item.weight}
                        </span>
                      </div>

                      {isDeleting ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 rounded-lg bg-[#F3E9DE] text-[#6D5A49] text-[11px] font-bold cursor-pointer"
                          >
                            取消
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteFood(item.id);
                              setConfirmDeleteId(null);
                              showToast(`已删除「${item.name}」`);
                            }}
                            className="px-2 py-1 rounded-lg bg-[#E5484D] text-white text-[11px] font-bold cursor-pointer"
                          >
                            确认删
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(item)}
                            className="p-1.5 rounded-lg text-[#7A6857] hover:bg-[#FFF3E6] hover:text-[#FF6B35] cursor-pointer"
                            aria-label={`编辑${item.name}`}
                          >
                            <EditIcon className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            className="p-1.5 rounded-lg text-[#9D8876] hover:bg-[#FEECEC] hover:text-[#E5484D] cursor-pointer"
                            aria-label={`删除${item.name}`}
                          >
                            <TrashIcon className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <FoodFormModal
        open={modalOpen}
        editingItem={editingItem}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
      />
    </div>
  );
};
