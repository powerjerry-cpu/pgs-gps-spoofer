/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Search, MapPin, Navigation, Star, Heart } from 'lucide-react';
import { Coordinate, FavoriteLocation, Waypoint } from '../types';

interface MapContainerProps {
  currentPos: Coordinate;
  onPositionChange: (pos: Coordinate) => void;
  waypoints: Waypoint[];
  onAddWaypoint: (pos: Coordinate) => void;
  onRemoveWaypoint: (index: number) => void;
  favorites: FavoriteLocation[];
  onAddFavorite: (name: string, pos: Coordinate) => void;
  isAutoWalking: boolean;
  addLog: (msg: string, type?: 'info' | 'success' | 'warning' | 'error' | 'gps') => void;
}

export default function MapContainer({
  currentPos,
  onPositionChange,
  waypoints,
  onAddWaypoint,
  onRemoveWaypoint,
  favorites,
  onAddFavorite,
  isAutoWalking,
  addLog
}: MapContainerProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const currentMarkerRef = useRef<L.Marker | null>(null);
  const waypointsPolylineRef = useRef<L.Polyline | null>(null);
  const waypointMarkersRef = useRef<L.Marker[]>([]);
  const favoriteMarkersRef = useRef<L.Marker[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isAddingFavorite, setIsAddingFavorite] = useState(false);
  const [newFavoriteName, setNewFavoriteName] = useState('');

  // Initializing Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Fix default marker icons using standard unpkg images
    const defaultIcon = L.icon({
      iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
      shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34],
    });
    L.Marker.prototype.options.icon = defaultIcon;

    // Create Map instance
    const map = L.map(mapContainerRef.current, {
      zoomControl: false,
    }).setView([currentPos.lat, currentPos.lng], 15);

    // Add Tile Layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap contributors'
    }).addTo(map);

    // Add zoom control at bottom right
    L.control.zoom({ position: 'bottomright' }).addTo(map);

    mapRef.current = map;

    // Handle Resize to fix grey map / blank loading issues
    const resizeObserver = new ResizeObserver(() => {
      if (mapRef.current) {
        mapRef.current.invalidateSize();
      }
    });
    if (mapContainerRef.current) {
      resizeObserver.observe(mapContainerRef.current);
    }

    // Backup timeouts for size validation
    setTimeout(() => {
      if (mapRef.current) {
        mapRef.current.invalidateSize();
      }
    }, 300);

    setTimeout(() => {
      if (mapRef.current) {
        mapRef.current.invalidateSize();
      }
    }, 1200);

    // Handle Map Clicks to update position or add waypoints
    map.on('click', (e: L.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng;
      // Round to 6 decimals for cleanliness
      const targetPos = { lat: parseFloat(lat.toFixed(6)), lng: parseFloat(lng.toFixed(6)) };
      onPositionChange(targetPos);
      addLog(`在地圖上選擇位置: Lat ${targetPos.lat}, Lng ${targetPos.lng}`, 'gps');
    });

    addLog('模擬地圖載入成功', 'success');

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Update center marker when coordinates change
  useEffect(() => {
    if (!mapRef.current) return;

    const map = mapRef.current;

    // Custom yellow/red icon for current mock location
    const trainerIcon = L.divIcon({
      className: 'custom-trainer-marker',
      html: `
        <div class="relative flex items-center justify-center">
          <span class="animate-ping absolute inline-flex h-10 w-10 rounded-full bg-blue-400 opacity-75"></span>
          <div class="relative flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 border-2 border-white shadow-lg text-white">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-crosshair animate-spin-slow"><circle cx="12" cy="12" r="10"/><line x1="22" y1="12" x2="18" y2="12"/><line x1="6" y1="12" x2="2" y2="12"/><line x1="12" y1="6" x2="12" y2="2"/><line x1="12" y1="22" x2="12" y2="18"/></svg>
          </div>
        </div>
      `,
      iconSize: [40, 40],
      iconAnchor: [20, 20],
    });

    if (currentMarkerRef.current) {
      currentMarkerRef.current.setLatLng([currentPos.lat, currentPos.lng]);
    } else {
      currentMarkerRef.current = L.marker([currentPos.lat, currentPos.lng], {
        icon: trainerIcon,
        zIndexOffset: 1000,
      })
        .addTo(map)
        .bindPopup('<b>目前虛擬定位點</b>')
        .openPopup();
    }

    // Only pan map if not auto-walking or if user specifically teleports
    // During auto-walk, let the marker slide, but keep map centered occasionally
    if (!isAutoWalking) {
      map.panTo([currentPos.lat, currentPos.lng]);
    }
  }, [currentPos, isAutoWalking]);

  // Update waypoints polyline & waypoints markers
  useEffect(() => {
    if (!mapRef.current) return;
    const map = mapRef.current;

    // Remove previous markers
    waypointMarkersRef.current.forEach(m => m.remove());
    waypointMarkersRef.current = [];

    if (waypointsPolylineRef.current) {
      waypointsPolylineRef.current.remove();
    }

    if (waypoints.length === 0) return;

    // Add new waypoint markers
    const latlngs: L.LatLngExpression[] = [];

    waypoints.forEach((wp, index) => {
      latlngs.push([wp.lat, wp.lng]);

      const isFirst = index === 0;
      const isLast = index === waypoints.length - 1;

      const wpIcon = L.divIcon({
        className: 'custom-waypoint-marker',
        html: `
          <div class="flex items-center justify-center flex-col">
            <div class="flex h-6 w-6 items-center justify-center rounded-full ${
              isFirst ? 'bg-emerald-600' : isLast ? 'bg-red-600' : 'bg-amber-500'
            } border-2 border-white shadow-md text-white font-bold text-xs">
              ${index + 1}
            </div>
            <div class="bg-slate-900 text-[10px] text-white px-1 py-0.5 rounded shadow mt-0.5 whitespace-nowrap">
              WP ${index + 1}
            </div>
          </div>
        `,
        iconSize: [40, 40],
        iconAnchor: [20, 12],
      });

      const marker = L.marker([wp.lat, wp.lng], { icon: wpIcon })
        .addTo(map)
        .bindPopup(`
          <div class="p-1 font-sans">
            <p class="font-bold text-slate-800">路徑節點 ${index + 1}</p>
            <p class="text-xs text-slate-500">Lat: ${wp.lat.toFixed(5)}</p>
            <p class="text-xs text-slate-500">Lng: ${wp.lng.toFixed(5)}</p>
          </div>
        `);

      waypointMarkersRef.current.push(marker);
    });

    // Create new polyline connecting waypoints
    waypointsPolylineRef.current = L.polyline(latlngs, {
      color: '#3b82f6',
      weight: 4,
      dashArray: '5, 10',
      opacity: 0.8,
    }).addTo(map);
  }, [waypoints]);

  // Render Favorite locations as custom small pins
  useEffect(() => {
    if (!mapRef.current) return;
    const map = mapRef.current;

    // Clean old markers
    favoriteMarkersRef.current.forEach(m => m.remove());
    favoriteMarkersRef.current = [];

    favorites.forEach(fav => {
      const favIcon = L.divIcon({
        className: 'custom-favorite-marker',
        html: `
          <div class="flex items-center justify-center">
            <div class="flex h-7 w-7 items-center justify-center rounded-full bg-rose-500 border border-white shadow-md text-white">
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
            </div>
          </div>
        `,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      const marker = L.marker([fav.lat, fav.lng], { icon: favIcon })
        .addTo(map)
        .bindPopup(`
          <div class="p-2 font-sans min-w-[120px]">
            <p class="font-bold text-rose-600 flex items-center gap-1">
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
              ${fav.name}
            </p>
            <p class="text-xs text-slate-500 mt-1">Lat: ${fav.lat.toFixed(5)}</p>
            <p class="text-xs text-slate-500">Lng: ${fav.lng.toFixed(5)}</p>
            <button onclick="window.teleportToFav(${fav.lat}, ${fav.lng})" class="mt-2 w-full text-center bg-rose-50 text-rose-600 rounded py-1 text-[11px] font-semibold hover:bg-rose-100 transition">
              傳送至此點
            </button>
          </div>
        `);

      favoriteMarkersRef.current.push(marker);
    });

    // Attach global helper to window for dynamic popups to call
    (window as any).teleportToFav = (lat: number, lng: number) => {
      onPositionChange({ lat, lng });
      addLog(`傳送至最愛點: Lat ${lat}, Lng ${lng}`, 'success');
    };
  }, [favorites]);

  // Geocoding Search using OSM Nominatim
  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setSearchLoading(true);
    addLog(`正在搜尋地址: "${searchQuery}"`, 'info');
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}`
      );
      const data = await response.json();
      setSearchResults(data);

      if (data && data.length > 0) {
        const firstResult = data[0];
        const targetPos = {
          lat: parseFloat(firstResult.lat),
          lng: parseFloat(firstResult.lon),
        };
        onPositionChange(targetPos);
        if (mapRef.current) {
          mapRef.current.setView([targetPos.lat, targetPos.lng], 16);
        }
        addLog(`成功定位到: ${firstResult.display_name}`, 'success');
      } else {
        addLog(`找不到關於 "${searchQuery}" 的定位資訊`, 'warning');
      }
    } catch (err) {
      console.error(err);
      addLog('定位搜尋服務暫時無法存取', 'error');
    } finally {
      setSearchLoading(false);
    }
  };

  const handleSelectSearchResult = (res: any) => {
    const targetPos = {
      lat: parseFloat(res.lat),
      lng: parseFloat(res.lon),
    };
    onPositionChange(targetPos);
    if (mapRef.current) {
      mapRef.current.setView([targetPos.lat, targetPos.lng], 16);
    }
    setSearchResults([]);
    addLog(`定位切換至: ${res.display_name}`, 'success');
  };

  const handleAddCurrentToFavorite = () => {
    if (!newFavoriteName.trim()) return;
    onAddFavorite(newFavoriteName, currentPos);
    setNewFavoriteName('');
    setIsAddingFavorite(false);
  };

  const handleTeleportCurrentLocation = () => {
    // Attempt standard browser geolocation for localizing
    if (navigator.geolocation) {
      addLog('正在獲取您真實的 GPS 座標作為起點...', 'info');
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = parseFloat(position.coords.latitude.toFixed(6));
          const lng = parseFloat(position.coords.longitude.toFixed(6));
          onPositionChange({ lat, lng });
          if (mapRef.current) {
            mapRef.current.setView([lat, lng], 16);
          }
          addLog(`已成功同步真實 GPS 起點: Lat ${lat}, Lng ${lng}`, 'success');
        },
        (error) => {
          addLog(`GPS 定位獲取失敗 (${error.message})，使用預設座標`, 'warning');
        }
      );
    } else {
      addLog('瀏覽器不支援本機定位獲取', 'error');
    }
  };

  return (
    <div className="relative w-full h-full min-h-[400px] bg-slate-900 overflow-hidden flex flex-col rounded-xl border border-slate-800 shadow-2xl">
      {/* Map Header with Address Search */}
      <div className="absolute top-4 left-4 right-4 z-[1000] flex flex-col md:flex-row gap-2">
        <form onSubmit={handleSearch} className="flex-1 flex gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="搜尋城市、景點或經緯度 (例: 台北 101, Central Park)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-950/90 text-white placeholder-slate-400 text-sm pl-10 pr-4 py-2.5 rounded-lg border border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent backdrop-blur-md shadow-lg"
            />
            <Search className="absolute left-3.5 top-3 text-slate-400 w-4 h-4" />
          </div>
          <button
            type="submit"
            disabled={searchLoading}
            className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2.5 rounded-lg text-sm font-semibold shadow-lg hover:shadow-blue-500/20 active:scale-95 transition flex items-center gap-1"
          >
            {searchLoading ? '搜尋中...' : '前往定位'}
          </button>
        </form>

        <div className="flex gap-2">
          <button
            onClick={handleTeleportCurrentLocation}
            className="bg-emerald-600 hover:bg-emerald-500 text-white p-2.5 rounded-lg shadow-lg hover:shadow-emerald-500/20 active:scale-95 transition flex items-center justify-center gap-1.5 text-sm font-semibold"
            title="取得真實位置"
          >
            <Navigation className="w-4 h-4" />
            <span>取得定位</span>
          </button>

          <button
            onClick={() => setIsAddingFavorite(true)}
            className="bg-rose-600 hover:bg-rose-500 text-white p-2.5 rounded-lg shadow-lg hover:shadow-rose-500/20 active:scale-95 transition flex items-center justify-center gap-1.5 text-sm font-semibold"
            title="加到最愛"
          >
            <Heart className="w-4 h-4 fill-white" />
            <span>收藏此點</span>
          </button>
        </div>
      </div>

      {/* Search results list dropdown */}
      {searchResults.length > 0 && (
        <div className="absolute top-16 left-4 right-4 md:right-[180px] z-[1000] bg-slate-950/95 border border-slate-800 rounded-lg shadow-2xl max-h-[220px] overflow-y-auto backdrop-blur-md">
          {searchResults.map((res, index) => (
            <div
              key={index}
              onClick={() => handleSelectSearchResult(res)}
              className="px-4 py-3 border-b border-slate-900 hover:bg-slate-900 cursor-pointer text-xs text-slate-300 flex items-start gap-2.5 transition"
            >
              <MapPin className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-slate-200">{res.display_name.split(',')[0]}</p>
                <p className="text-[10px] text-slate-500 mt-0.5">{res.display_name}</p>
                <p className="text-[9px] font-mono text-emerald-500 mt-1">
                  Lat: {parseFloat(res.lat).toFixed(6)}, Lng: {parseFloat(res.lon).toFixed(6)}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Favorite Adding Dialog */}
      {isAddingFavorite && (
        <div className="absolute inset-0 bg-slate-950/70 z-[1001] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 w-full max-w-sm shadow-2xl">
            <h3 className="text-sm font-bold text-white mb-2 flex items-center gap-1.5">
              <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
              加入我的最愛收藏點
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              將目前的虛擬定位座標保存至收藏庫：<br />
              <span className="font-mono text-blue-400">Lat: {currentPos.lat.toFixed(6)}, Lng: {currentPos.lng.toFixed(6)}</span>
            </p>
            <input
              type="text"
              placeholder="輸入地點標籤 (例如: 大安森林公園, 補給熱點)..."
              value={newFavoriteName}
              onChange={(e) => setNewFavoriteName(e.target.value)}
              className="w-full bg-slate-950 text-white px-3 py-2 rounded border border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 mb-4"
              autoFocus
            />
            <div className="flex justify-end gap-2 text-xs font-semibold">
              <button
                onClick={() => setIsAddingFavorite(false)}
                className="px-3.5 py-2 rounded bg-slate-800 text-slate-300 hover:bg-slate-700"
              >
                取消
              </button>
              <button
                onClick={handleAddCurrentToFavorite}
                disabled={!newFavoriteName.trim()}
                className="px-3.5 py-2 rounded bg-rose-600 text-white hover:bg-rose-500 disabled:opacity-50"
              >
                儲存收藏
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Leaflet Map Div */}
      <div ref={mapContainerRef} className="flex-1 w-full h-full z-10" />

      {/* Floating Instructions HUD */}
      <div className="absolute bottom-4 left-4 z-[1000] bg-slate-950/85 backdrop-blur-md px-3 py-2 rounded-lg border border-slate-800 text-[11px] text-slate-400 shadow-lg pointer-events-none flex flex-col gap-1 max-w-[260px]">
        <div className="flex items-center gap-1.5 text-white font-medium">
          <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
          <span>地圖控制面板說明</span>
        </div>
        <p>🗺️ 點擊地圖任意處：直接模擬傳送(Teleport)</p>
        <p>🎯 點擊 [收藏此點]：儲存当前緯度為我的最愛</p>
        <p>🚀 支援全球即時地址與經緯度搜尋定位</p>
      </div>
    </div>
  );
}
