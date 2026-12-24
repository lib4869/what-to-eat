import React, { useMemo } from 'react';
import type { FoodItem } from '../types';
import { StarIcon } from './Icons';

interface SlotSpinnerProps {
  reelItems: FoodItem[];
  targetIndex: number;
  isSpinning: boolean;
  hasResult: boolean;
  currentResult: FoodItem | null;
  candidateCount: number;
  totalWeight: number;
  confettiKey: number;
  onSpinClick: () => void;
  disabled: boolean;
}

const ITEM_HEIGHT = 112; // px

const CONFETTI_PARTICLES = Array.from({ length: 14 }, (_, i) => {
  const angle = (i / 14) * Math.PI * 2;
  const dist = 76 + (i % 3) * 28;
  const tx = Math.round(Math.cos(angle) * dist);
  const ty = Math.round(Math.sin(angle) * dist) - 10;
  const rot = (i % 2 === 0 ? 1 : -1) * (120 + i * 22);
  const colors = ['#FF6B35', '#FF9F1C', '#FFD166', '#EF476F', '#06D6A0'];
  return {
    id: i,
    tx: `${tx}px`,
    ty: `${ty}px`,
    rot: `${rot}deg`,
    color: colors[i % colors.length],
    size: i % 3 === 0 ? 9 : 7,
    round: i % 2 === 0,
  };
});

export const SlotSpinner: React.FC<SlotSpinnerProps> = ({
  reelItems,
  targetIndex,
  isSpinning,
  hasResult,
  currentResult,
  candidateCount,
  totalWeight,
  confettiKey,
  onSpinClick,
  disabled,
}) => {
  const probabilityPct = useMemo(() => {
    if (!currentResult || totalWeight <= 0) return null;
    return Math.round((currentResult.weight / totalWeight) * 100);
  }, [currentResult, totalWeight]);

  // Keep target slot centered inside 224px viewport (offset = ITEM_HEIGHT / 2)
  const translateY = useMemo(() => {
    if (reelItems.length === 0) return 0;
    const centerOffset = ITEM_HEIGHT / 2;
    return centerOffset - targetIndex * ITEM_HEIGHT;
  }, [reelItems.length, targetIndex]);

  return (
    <div className="relative rounded-[28px] bg-white border border-[#F1E3D3] shadow-[0_14px_38px_-14px_rgba(255,107,53,0.22)] p-3.5 overflow-hidden">
      {/* Top decorative mini marquee dots */}
      <div className="flex items-center justify-between px-2 pb-2.5">
        <div className="flex items-center gap-1.5">
          <span
            className={`w-2 h-2 rounded-full transition-colors ${
              isSpinning ? 'bg-[#FF6B35] animate-ping' : 'bg-[#FFB08E]'
            }`}
          />
          <span className="text-[11px] font-semibold tracking-wider text-[#9A816A]">
            {isSpinning ? '正在为你疯狂挑选…' : hasResult ? '就决定是你啦' : '加权美食摇号机'}
          </span>
        </div>
        <span className="text-[11px] font-medium text-[#B39B84] bg-[#FFF5EB] px-2 py-0.5 rounded-full">
          星级越高概率越高
        </span>
      </div>

      {/* Main slot viewport */}
      <div
        className="relative rounded-[22px] bg-gradient-to-b from-[#FFF3E6] via-[#FFFBF5] to-[#FFF3E6] border border-[#F3E1CE] overflow-hidden select-none"
        style={{ height: `${ITEM_HEIGHT * 2}px` }}
      >
        {/* Subtle center focus frame */}
        <div
          className={`pointer-events-none absolute left-2.5 right-2.5 rounded-[18px] border-2 transition-all duration-300 z-10 ${
            hasResult && !isSpinning
              ? 'border-[#FF6B35] shadow-[0_0_0_4px_rgba(255,107,53,0.12)]'
              : 'border-[#FFD4BD]'
          }`}
          style={{
            top: `${ITEM_HEIGHT / 2}px`,
            height: `${ITEM_HEIGHT}px`,
          }}
        />

        {/* Side pointer arrows */}
        <div className="pointer-events-none absolute left-1 top-1/2 -translate-y-1/2 z-20 w-2.5 h-5 flex items-center">
          <div className="w-0 h-0 border-y-[7px] border-y-transparent border-l-[9px] border-l-[#FF6B35]" />
        </div>
        <div className="pointer-events-none absolute right-1 top-1/2 -translate-y-1/2 z-20 w-2.5 h-5 flex items-center justify-end">
          <div className="w-0 h-0 border-y-[7px] border-y-transparent border-r-[9px] border-r-[#FF6B35]" />
        </div>

        {/* Soft top & bottom fade masks */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-[#FFF3E6] via-[#FFF3E6]/75 to-transparent z-10" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#FFF3E6] via-[#FFF3E6]/75 to-transparent z-10" />

        {/* Idle welcoming display */}
        {!isSpinning && !hasResult && (
          <button
            type="button"
            disabled={disabled}
            onClick={onSpinClick}
            className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
          >
            <div className="text-[52px] leading-none animate-float-slow">
              🍱
            </div>
            <div className="text-[18px] font-bold text-[#2B2118]">
              今天想吃点什么？
            </div>
            <div className="text-[12px] text-[#8E7966]">
              当前匹配 <span className="font-bold text-[#FF6B35]">{candidateCount}</span> 道美食 · 点击开摇
            </div>
          </button>
        )}

        {/* Animated scrolling reel strip */}
        {(isSpinning || hasResult) && reelItems.length > 0 && (
          <div
            className="w-full will-change-transform"
            style={{
              transform: `translate3d(0, ${translateY}px, 0)`,
              transition: isSpinning
                ? 'transform 2250ms cubic-bezier(0.11, 0.86, 0.14, 1)'
                : 'none',
            }}
          >
            {reelItems.map((item, idx) => {
              const isWinner = hasResult && !isSpinning && idx === targetIndex;
              return (
                <div
                  key={`${item.id}-${idx}`}
                  className="flex items-center justify-center px-6"
                  style={{ height: `${ITEM_HEIGHT}px` }}
                >
                  <div
                    className={`flex items-center gap-3.5 w-full max-w-[300px] ${
                      isWinner ? 'animate-pop-in' : ''
                    }`}
                  >
                    <div className="w-[62px] h-[62px] shrink-0 rounded-[18px] bg-[#FFF2E4] border border-[#F4DFCB] flex items-center justify-center text-[34px] shadow-xs">
                      {item.emoji}
                    </div>
                    <div className="min-w-0 flex-1 text-left">
                      <div className="text-[22px] font-extrabold text-[#2B2118] truncate leading-tight">
                        {item.name}
                      </div>
                      <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                        <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded-md bg-[#FFEBE0] text-[#E8531E]">
                          {item.budget}
                        </span>
                        <span className="text-[11px] font-medium px-1.5 py-0.5 rounded-md bg-[#FFF4E0] text-[#B86A00]">
                          {item.taste}
                        </span>
                        <span className="inline-flex items-center text-[#FF9F1C]">
                          {Array.from({ length: item.weight }).map((_, s) => (
                            <StarIcon
                              key={s}
                              filled
                              className="w-3.5 h-3.5"
                            />
                          ))}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Confetti burst when a dish lands */}
        {confettiKey > 0 && hasResult && !isSpinning && (
          <div
            key={confettiKey}
            className="pointer-events-none absolute inset-0 flex items-center justify-center z-30"
          >
            {CONFETTI_PARTICLES.map((p) => (
              <span
                key={p.id}
                className={`confetti-dot absolute ${p.round ? 'rounded-full' : 'rounded-xs'}`}
                style={
                  {
                    width: `${p.size}px`,
                    height: `${p.size}px`,
                    backgroundColor: p.color,
                    '--tx': p.tx,
                    '--ty': p.ty,
                    '--rot': p.rot,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>
        )}
      </div>

      {/* Subtle revealed meta bar */}
      {hasResult && !isSpinning && currentResult && (
        <div className="mt-2.5 px-2.5 py-2 rounded-[14px] bg-[#FFF8F0] border border-[#F4E6D6] flex items-center justify-between gap-2 text-[12px]">
          <span className="text-[#7A6857] truncate">
            {currentResult.note || `${currentResult.modes.join(' / ')} · ${currentResult.mealTimes.join('/')}`}
          </span>
          {probabilityPct !== null && (
            <span className="shrink-0 font-semibold text-[#E8531E] bg-[#FFEADF] px-2 py-0.5 rounded-full text-[11px]">
              命中率 {probabilityPct}%
            </span>
          )}
        </div>
      )}
    </div>
  );
};
