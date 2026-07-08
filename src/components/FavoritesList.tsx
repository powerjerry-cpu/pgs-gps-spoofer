/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Star, MapPin, Trash2, Globe, Heart, ShieldAlert } from 'lucide-react';
import { Coordinate, FavoriteLocation } from '../types';

interface FavoritesListProps {
  favorites: FavoriteLocation[];
  onSelectFavorite: (fav: FavoriteLocation) => void;
  onRemoveFavorite: (id: string) => void;
  onAddDefaultHotspots: () => void;
  addLog: (msg: string, type?: 'info' | 'success' | 'warning' | 'error' | 'gps') => void;
}

export default function FavoritesList({
  favorites,
  onSelectFavorite,
  onRemoveFavorite,
  onAddDefaultHotspots,
  addLog
}: FavoritesListProps) {

  const handleSelect = (fav: FavoriteLocation) => {
    onSelectFavorite(fav);
    addLog(`載入收藏點「${fav.name}」: Lat ${fav.lat}, Lng ${fav.lng}`, 'success');
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col gap-4 shadow-xl">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
          <Heart className="w-4 h-4 text-rose-500 fill-rose-500" />
          PGS 收藏點 (我的最愛)
        </h3>
        <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-rose-950 border border-rose-500/30 text-rose-400">
          已收藏 {favorites.length}
        </span>
      </div>

      {favorites.length === 0 ? (
        <div className="border border-dashed border-slate-800 rounded-lg p-5 text-center text-xs text-slate-500 flex flex-col items-center justify-center gap-3">
          <Star className="w-6 h-6 text-slate-600" />
          <div>
            <p>目前尚無收藏地點。</p>
            <p className="text-[10px] text-slate-600 mt-1">可在地圖上方點選 [收藏此點]，或載入全球熱門推薦點</p>
          </div>
          <button
            onClick={() => {
              onAddDefaultHotspots();
              addLog('成功載入全球精選 PGS 補給站與抓寶熱點！', 'success');
            }}
            className="mt-2 bg-gradient-to-r from-rose-600 to-rose-500 hover:from-rose-500 hover:to-rose-400 text-white font-bold py-1.5 px-3 rounded text-[11px] active:scale-95 transition"
          >
            載入全球推薦景點 🌍
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-1.5 max-h-[220px] overflow-y-auto pr-1">
          {favorites.map((fav) => (
            <div
              key={fav.id}
              className="bg-slate-950/40 hover:bg-slate-950/80 border border-slate-850 rounded p-2.5 flex items-center justify-between text-xs transition group"
            >
              <div
                onClick={() => handleSelect(fav)}
                className="flex items-start gap-2 overflow-hidden cursor-pointer flex-1"
              >
                <MapPin className="w-4 h-4 text-rose-500 flex-shrink-0 mt-0.5" />
                <div className="overflow-hidden">
                  <p className="font-bold text-slate-200 group-hover:text-rose-400 transition truncate">
                    {fav.name}
                  </p>
                  <p className="text-[9px] font-mono text-slate-500 truncate mt-0.5">
                    Lat: {fav.lat.toFixed(6)}, Lng: {fav.lng.toFixed(6)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => handleSelect(fav)}
                  className="bg-slate-900 border border-slate-800 text-[10px] text-slate-400 hover:text-white hover:bg-rose-950/40 hover:border-rose-900/40 px-2 py-1 rounded transition"
                >
                  傳送
                </button>
                <button
                  onClick={() => {
                    onRemoveFavorite(fav.id);
                    addLog(`已刪除最愛收藏：${fav.name}`, 'warning');
                  }}
                  className="text-slate-500 hover:text-red-400 p-1 rounded transition"
                  title="刪除此收藏"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {favorites.length > 0 && (
        <div className="bg-slate-950/40 border border-slate-850 rounded-lg p-2.5 flex items-start gap-2">
          <Globe className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5" />
          <p className="text-[10px] text-slate-500 leading-normal">
            點擊收藏列表中的任意名稱可進行**直接座標傳送（Teleport）**。所有收藏數據均自動保存至本機。
          </p>
        </div>
      )}
    </div>
  );
}
