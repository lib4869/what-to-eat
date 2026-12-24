import React, { useEffect, useState } from 'react';
import type {
  BudgetTier,
  DiningMode,
  FoodItem,
  MealTime,
  TasteType,
  WeightLevel,
} from '../types';
import { EMOJI_SUGGESTIONS } from '../data/presetFoods';
import { generateId } from '../utils/storage';
import { CloseIcon, StarIcon } from './Icons';

interface FoodFormModalProps {
  open: boolean;
  editingItem: FoodItem | null;
  onClose: () => void;
  onSave: (item: FoodItem) => void;
}

const ALL_MEALS: MealTime[] = ['早餐', '午餐', '晚餐', '夜宵'];
const ALL_MODES: DiningMode[] = ['外卖', '堂食'];
const ALL_BUDGETS: BudgetTier[] = ['¥20内', '¥20-40', '犒劳一下'];
const ALL_TASTES: TasteType[] = ['清淡', '重口辣', '有汤水'];

export const FoodFormModal: React.FC<FoodFormModalProps> = ({
  open,
  editingItem,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('🍲');
  const [mealTimes, setMealTimes] = useState<MealTime[]>(['午餐', '晚餐']);
  const [modes, setModes] = useState<DiningMode[]>(['外卖', '堂食']);
  const [budget, setBudget] = useState<BudgetTier>('¥20-40');
  const [taste, setTaste] = useState<TasteType>('清淡');
  const [weight, setWeight] = useState<WeightLevel>(2);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingItem) {
      setName(editingItem.name);
      setEmoji(editingItem.emoji);
      setMealTimes(editingItem.mealTimes);
      setModes(editingItem.modes);
      setBudget(editingItem.budget);
      setTaste(editingItem.taste);
      setWeight(editingItem.weight);
      setNote(editingItem.note ?? '');
    } else {
      setName('');
      setEmoji('🍲');
      setMealTimes(['午餐', '晚餐']);
      setModes(['外卖', '堂食']);
      setBudget('¥20-40');
      setTaste('清淡');
      setWeight(2);
      setNote('');
    }
  }, [open, editingItem]);

  if (!open) return null;

  const toggleMeal = (m: MealTime) => {
    setMealTimes((prev) =>
      prev.includes(m)
        ? prev.length > 1
          ? prev.filter((x) => x !== m)
          : prev
        : [...prev, m]
    );
  };

  const toggleMode = (m: DiningMode) => {
    setModes((prev) =>
      prev.includes(m)
        ? prev.length > 1
          ? prev.filter((x) => x !== m)
          : prev
        : [...prev, m]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('请填写菜品名称');
      return;
    }
    onSave({
      id: editingItem ? editingItem.id : generateId('food'),
      name: trimmed.slice(0, 20),
      emoji: emoji || '🍽️',
      mealTimes,
      modes,
      budget,
      taste,
      weight,
      enabled: editingItem ? editingItem.enabled : true,
      note: note.trim().slice(0, 40) || undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#2B2118]/45 backdrop-blur-[2px]">
      <div
        className="absolute inset-0"
        onClick={onClose}
        aria-hidden="true"
      />
      <form
        onSubmit={handleSubmit}
        className="relative w-full max-w-[440px] max-h-[88dvh] overflow-y-auto rounded-t-[28px] bg-[#FFFBF5] px-5 pt-4 pb-safe shadow-2xl animate-sheet-up space-y-4"
      >
        <div className="w-10 h-1 rounded-full bg-[#E5D5C3] mx-auto -mt-1 mb-1" />

        <div className="flex items-center justify-between">
          <h2 className="text-[18px] font-black text-[#2B2118]">
            {editingItem ? '编辑美食' : '新增美食'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#F5EAE0] flex items-center justify-center text-[#7A6857] cursor-pointer"
            aria-label="关闭"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Name & emoji */}
        <div className="space-y-2">
          <label className="block text-[12px] font-bold text-[#7A6857]">
            菜品名称
          </label>
          <div className="flex items-center gap-2">
            <div className="w-11 h-11 shrink-0 rounded-2xl bg-[#FFF2E4] border border-[#F1DFCC] flex items-center justify-center text-[24px]">
              {emoji}
            </div>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder="比如：猪肚鸡、潮汕牛肉丸…"
              maxLength={20}
              className="flex-1 h-11 px-3.5 rounded-2xl bg-white border border-[#EEDEC9] text-[15px] text-[#2B2118] outline-none focus:border-[#FF6B35]"
            />
          </div>
          {error && <p className="text-[12px] text-[#E8531E] font-medium">{error}</p>}

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
            {EMOJI_SUGGESTIONS.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => setEmoji(em)}
                className={`w-9 h-9 shrink-0 rounded-xl flex items-center justify-center text-[20px] cursor-pointer border transition-all ${
                  emoji === em
                    ? 'bg-[#FFEBE0] border-[#FF6B35] scale-105'
                    : 'bg-white border-[#F2E5D7]'
                }`}
              >
                {em}
              </button>
            ))}
          </div>
        </div>

        {/* Meal Times */}
        <div className="space-y-1.5">
          <span className="block text-[12px] font-bold text-[#7A6857]">
            适合时段（可多选）
          </span>
          <div className="grid grid-cols-4 gap-2">
            {ALL_MEALS.map((m) => {
              const active = mealTimes.includes(m);
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => toggleMeal(m)}
                  className={`py-2 rounded-xl text-[13px] font-bold border cursor-pointer transition-all ${
                    active
                      ? 'bg-[#FF6B35] text-white border-[#FF6B35]'
                      : 'bg-white text-[#6D5A49] border-[#EEDEC9]'
                  }`}
                >
                  {m}
                </button>
              );
            })}
          </div>
        </div>

        {/* Modes */}
        <div className="space-y-1.5">
          <span className="block text-[12px] font-bold text-[#7A6857]">
            就餐方式（可多选）
          </span>
          <div className="grid grid-cols-2 gap-2">
            {ALL_MODES.map((m) => {
              const active = modes.includes(m);
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => toggleMode(m)}
                  className={`py-2 rounded-xl text-[13px] font-bold border cursor-pointer transition-all ${
                    active
                      ? 'bg-[#FF6B35] text-white border-[#FF6B35]'
                      : 'bg-white text-[#6D5A49] border-[#EEDEC9]'
                  }`}
                >
                  {m}
                </button>
              );
            })}
          </div>
        </div>

        {/* Budget & Taste */}
        <div className="grid grid-cols-1 gap-3">
          <div className="space-y-1.5">
            <span className="block text-[12px] font-bold text-[#7A6857]">
              预算档位
            </span>
            <div className="grid grid-cols-3 gap-2">
              {ALL_BUDGETS.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBudget(b)}
                  className={`py-2 rounded-xl text-[13px] font-bold border cursor-pointer transition-all ${
                    budget === b
                      ? 'bg-[#FF6B35] text-white border-[#FF6B35]'
                      : 'bg-white text-[#6D5A49] border-[#EEDEC9]'
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-[12px] font-bold text-[#7A6857]">
              口味偏好
            </span>
            <div className="grid grid-cols-3 gap-2">
              {ALL_TASTES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTaste(t)}
                  className={`py-2 rounded-xl text-[13px] font-bold border cursor-pointer transition-all ${
                    taste === t
                      ? 'bg-[#FF6B35] text-white border-[#FF6B35]'
                      : 'bg-white text-[#6D5A49] border-[#EEDEC9]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Weight */}
        <div className="space-y-1.5">
          <span className="block text-[12px] font-bold text-[#7A6857]">
            喜爱权重（星级越高，摇中概率越大）
          </span>
          <div className="grid grid-cols-3 gap-2">
            {([1, 2, 3] as WeightLevel[]).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setWeight(lvl)}
                className={`py-2.5 rounded-xl border flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-all ${
                  weight === lvl
                    ? 'bg-[#FFF0E6] border-[#FF6B35] text-[#E8531E]'
                    : 'bg-white border-[#EEDEC9] text-[#8E7966]'
                }`}
              >
                <span className="inline-flex text-[#FF9F1C]">
                  {Array.from({ length: lvl }).map((_, idx) => (
                    <StarIcon key={idx} filled className="w-4 h-4" />
                  ))}
                </span>
                <span className="text-[11px] font-bold">
                  {lvl === 1 ? '偶尔吃' : lvl === 2 ? '挺喜欢' : '心头爱'}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Optional Note */}
        <div className="space-y-1.5">
          <label className="block text-[12px] font-bold text-[#7A6857]">
            一句话备注（选填）
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="例如：记得少放香菜，加个卤蛋"
            maxLength={40}
            className="w-full h-10 px-3.5 rounded-2xl bg-white border border-[#EEDEC9] text-[14px] text-[#2B2118] outline-none focus:border-[#FF6B35]"
          />
        </div>

        <button
          type="submit"
          className="w-full py-3.5 rounded-[20px] bg-gradient-to-r from-[#FF6B35] to-[#FF8547] text-white text-[16px] font-black shadow-[0_8px_18px_-6px_rgba(255,107,53,0.6)] btn-press cursor-pointer"
        >
          {editingItem ? '保存修改' : '加入我的菜单'}
        </button>
      </form>
    </div>
  );
};
