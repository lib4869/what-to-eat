import React, { useMemo } from 'react';
import type { HistoryRecord } from '../types';
import {
  formatRecordDateGroup,
  formatTime,
  getStartOfWeekTimestamp,
} from '../utils/storage';
import { TrashIcon } from './Icons';

interface HistoryTabProps {
  history: HistoryRecord[];
  recent3DayIds: Set<string>;
  onDeleteRecord: (id: string) => void;
  onJumpToDecide: () => void;
  showToast: (msg: string) => void;
}

const MEDALS = ['🥇', '🥈', '🥉'];

export const HistoryTab: React.FC<HistoryTabProps> = ({
  history,
  recent3DayIds,
  onDeleteRecord,
  onJumpToDecide,
  showToast,
}) => {
  const sortedHistory = useMemo(
    () => [...history].sort((a, b) => b.timestamp - a.timestamp),
    [history]
  );

  // Weekly stats (Mon 00:00 -> now)
  const weeklyStats = useMemo(() => {
    const startOfWeek = getStartOfWeekTimestamp();
    const weekRecords = sortedHistory.filter((r) => r.timestamp >= startOfWeek);
    const counts = new Map<
      string,
      { name: string; emoji: string; count: number }
    >();

    for (const r of weekRecords) {
      const key = r.foodName;
      const existing = counts.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(key, { name: r.foodName, emoji: r.emoji, count: 1 });
      }
    }

    const top3 = Array.from(counts.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);

    return {
      totalThisWeek: weekRecords.length,
      top3,
      maxCount: top3[0]?.count ?? 1,
    };
  }, [sortedHistory]);

  // Group records by formatted date label
  const groupedRecords = useMemo(() => {
    const groups: Array<{ label: string; items: HistoryRecord[] }> = [];
    for (const r of sortedHistory) {
      const label = formatRecordDateGroup(r.timestamp);
      const last = groups[groups.length - 1];
      if (last && last.label === label) {
        last.items.push(r);
      } else {
        groups.push({ label, items: [r] });
      }
    }
    return groups;
  }, [sortedHistory]);

  return (
    <div className="px-4 pb-6 space-y-3.5">
      <header className="pt-safe flex items-center justify-between gap-2">
        <div>
          <h1 className="text-[22px] font-black tracking-tight text-[#2B2118]">
            干饭记录
          </h1>
          <p className="text-[12px] text-[#8E7966] mt-0.5">
            累计记录 {history.length} 顿 · 近3天吃过 {recent3DayIds.size} 种
          </p>
        </div>
      </header>

      {/* Weekly Top 3 card */}
      <section className="rounded-[24px] bg-gradient-to-br from-[#FFF6EB] to-[#FFFFFF] border border-[#F1DFCC] p-4 shadow-[0_8px_22px_-16px_rgba(255,107,53,0.3)] space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-black text-[#2B2118] flex items-center gap-1.5">
            <span>本周最爱 Top 3</span>
            <span>🔥</span>
          </h2>
          <span className="text-[11px] font-bold text-[#E8531E] bg-[#FFEBE0] px-2 py-0.5 rounded-full">
            本周已吃 {weeklyStats.totalThisWeek} 顿
          </span>
        </div>

        {weeklyStats.top3.length === 0 ? (
          <p className="text-[12px] text-[#9A846E] py-2">
            本周还没有干饭记录，去「帮我决定」摇一顿吧～
          </p>
        ) : (
          <div className="space-y-2.5">
            {weeklyStats.top3.map((entry, idx) => {
              const widthPct = Math.max(
                16,
                Math.round((entry.count / weeklyStats.maxCount) * 100)
              );
              return (
                <div key={entry.name} className="space-y-1">
                  <div className="flex items-center justify-between text-[13px]">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-[15px]">{MEDALS[idx]}</span>
                      <span className="text-[16px]">{entry.emoji}</span>
                      <span className="font-bold text-[#2B2118] truncate">
                        {entry.name}
                      </span>
                    </div>
                    <span className="font-extrabold text-[#FF6B35] shrink-0">
                      {entry.count} 次
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#F6E9DA] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${widthPct}%`,
                        background:
                          idx === 0
                            ? 'linear-gradient(90deg, #FF6B35, #FF9F1C)'
                            : idx === 1
                              ? '#FFA673'
                              : '#FFC7A3',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Records List */}
      {groupedRecords.length === 0 ? (
        <div className="rounded-[26px] bg-white border border-[#F1E3D3] px-5 py-10 text-center space-y-3">
          <div className="text-[44px] leading-none">🥢</div>
          <div className="text-[16px] font-bold text-[#2B2118]">
            还没有干饭足迹哦
          </div>
          <p className="text-[12px] text-[#8E7966]">
            在「帮我决定」点下「就它了！」后，会自动帮你记在这里
          </p>
          <button
            type="button"
            onClick={onJumpToDecide}
            className="mt-1 px-5 py-2.5 rounded-2xl bg-[#FF6B35] text-white text-[14px] font-bold shadow-[0_6px_14px_-6px_rgba(255,107,53,0.6)] btn-press cursor-pointer"
          >
            去摇一顿
          </button>
        </div>
      ) : (
        <div className="space-y-3.5">
          {groupedRecords.map((group) => (
            <div key={group.label} className="space-y-2">
              <div className="flex items-center gap-2 px-1">
                <span className="text-[12px] font-extrabold text-[#7D6652]">
                  {group.label}
                </span>
                <span className="text-[11px] text-[#B39B84]">
                  {group.items.length} 顿
                </span>
              </div>

              <div className="rounded-[22px] bg-white border border-[#F1E3D3] divide-y divide-[#F7EEE4] overflow-hidden">
                {group.items.map((rec) => (
                  <div
                    key={rec.id}
                    className="flex items-center gap-3 px-3.5 py-3"
                  >
                    <div className="w-10 h-10 rounded-[14px] bg-[#FFF3E6] border border-[#F4E1CD] flex items-center justify-center text-[22px] shrink-0">
                      {rec.emoji}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[15px] font-extrabold text-[#2B2118] truncate">
                          {rec.foodName}
                        </span>
                        <span className="text-[11px] font-semibold text-[#A08973] shrink-0">
                          {formatTime(rec.timestamp)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[#FFEBE0] text-[#E8531E]">
                          {rec.budget}
                        </span>
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-[#FFF4E0] text-[#B86A00]">
                          {rec.taste}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteRecord(rec.id);
                        showToast('已删除该条记录');
                      }}
                      aria-label={`删除${rec.foodName}记录`}
                      className="p-2 rounded-xl text-[#A9927C] hover:bg-[#FEECEC] hover:text-[#E5484D] btn-press cursor-pointer shrink-0"
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
