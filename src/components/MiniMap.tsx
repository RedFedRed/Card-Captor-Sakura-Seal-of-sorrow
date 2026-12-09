import React from 'react';
import { ROOM_LIST } from '../game/worldMap';
import { EnemyType } from '../game/types';

interface MiniMapProps {
  currentRoomId: string;
  visitedRooms: string[];
  defeatedBosses: EnemyType[];
  expanded?: boolean;
}

export const MiniMap: React.FC<MiniMapProps> = ({
  currentRoomId,
  visitedRooms,
  defeatedBosses,
  expanded = false,
}) => {
  const cellW = expanded ? 24 : 9;
  const cellH = expanded ? 18 : 7;
  const cols = 12;
  const rows = 6;
  const visitedSet = new Set(visitedRooms);

  return (
    <div
      className="relative bg-[#110c1c]/90 border border-amber-300/30 rounded p-1.5"
      style={{
        width: cols * cellW + 14,
        height: rows * cellH + 14,
      }}
    >
      <div className="relative w-full h-full">
        {ROOM_LIST.map((r) => {
          const isVisited = visitedSet.has(r.id);
          const isCurrent = r.id === currentRoomId;
          if (!isVisited && !expanded) return null;

          const spanX = Math.max(1, Math.round(r.width / 480));
          const spanY = Math.max(1, Math.round(r.height / 270));
          const left = r.gridX * cellW;
          const top = r.gridY * cellH;
          const width = spanX * cellW - 2;
          const height = spanY * cellH - 2;

          let bg = isVisited ? 'bg-indigo-500/45 border-indigo-300/60' : 'bg-slate-800/40 border-slate-700/40';
          if (r.warpMirror && isVisited) bg = 'bg-sky-500/45 border-sky-300/75';
          else if (r.saveShrine && isVisited) bg = 'bg-pink-500/45 border-pink-300/70';
          if (r.bossTrigger && isVisited) {
            const cleared = defeatedBosses.includes(r.bossTrigger);
            bg = cleared
              ? 'bg-amber-500/35 border-amber-300/70'
              : 'bg-rose-600/55 border-rose-300/80';
          }
          if (isCurrent) {
            bg = 'bg-amber-400 border-white shadow-[0_0_6px_rgba(251,191,36,0.9)]';
          }

          return (
            <div
              key={r.id}
              title={isVisited ? r.name : 'Unexplored'}
              className={`absolute border transition-colors ${bg}`}
              style={{
                left,
                top,
                width,
                height,
              }}
            >
              {expanded && isVisited && (
                <div className="w-full h-full flex items-center justify-center gap-0.5">
                  {r.warpMirror && <span className="text-[8px] font-bold text-sky-100">W</span>}
                  {r.saveShrine && !r.warpMirror && (
                    <span className="text-[8px] font-bold text-pink-200">S</span>
                  )}
                  {r.bossTrigger && <span className="text-[8px] font-bold text-amber-200">★</span>}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
