/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { Shield, Compass, Navigation, HelpCircle, Heart, Star, Smartphone, RefreshCw, Layers, Zap, Check, Play, Square, Info } from 'lucide-react';
import MapContainer from './components/MapContainer';
import Joystick from './components/Joystick';
import RoutePlanner from './components/RoutePlanner';
import FavoritesList from './components/FavoritesList';
import TelemetryPanel from './components/TelemetryPanel';
import { Coordinate, FavoriteLocation, Waypoint, MovementMode, LogMessage } from './types';

export default function App() {
  // Default coordinates (Taipei Daan Park)
  const defaultPos = { lat: 25.029658, lng: 121.535564 };

  const [currentPos, setCurrentPos] = useState<Coordinate>(() => {
    const cached = localStorage.getItem('pgs_current_pos');
    return cached ? JSON.parse(cached) : defaultPos;
  });
  
  const [lastPos, setLastPos] = useState<Coordinate | null>(null);

  const [speed, setSpeed] = useState<number>(9); // Default walking speed 9 km/h
  const [movementMode, setMovementMode] = useState<MovementMode>('walk');
  const [isAutoWalking, setIsAutoWalking] = useState<boolean>(false);
  const [isSimpleMode, setIsSimpleMode] = useState<boolean>(true); // Default to ultra-simple mode for beginners!

  // Favorites state
  const [favorites, setFavorites] = useState<FavoriteLocation[]>(() => {
    const cached = localStorage.getItem('pgs_favorites');
    return cached ? JSON.parse(cached) : [];
  });

  // Waypoints state (maximum 10)
  const [waypoints, setWaypoints] = useState<Waypoint[]>(() => {
    const cached = localStorage.getItem('pgs_waypoints');
    return cached ? JSON.parse(cached) : [];
  });

  // Log system state
  const [logs, setLogs] = useState<LogMessage[]>([
    {
      id: '1',
      timestamp: new Date().toLocaleTimeString(),
      type: 'success',
      message: '⚡ PGS 虛擬 GPS 定位核心系統初始化成功！'
    },
    {
      id: '2',
      timestamp: new Date().toLocaleTimeString(),
      type: 'info',
      message: '📱 已加載虛擬 Android 系統 API 位置接口 (Mock GPS Enabled)'
    }
  ]);

  // Persist Current Position
  useEffect(() => {
    localStorage.setItem('pgs_current_pos', JSON.stringify(currentPos));
  }, [currentPos]);

  // Persist Favorites
  useEffect(() => {
    localStorage.setItem('pgs_favorites', JSON.stringify(favorites));
  }, [favorites]);

  // Persist Waypoints
  useEffect(() => {
    localStorage.setItem('pgs_waypoints', JSON.stringify(waypoints));
  }, [waypoints]);

  // Append a message to the logging panel
  const addLog = (message: string, type: 'info' | 'success' | 'warning' | 'error' | 'gps' = 'info') => {
    const newLog: LogMessage = {
      id: Math.random().toString(),
      timestamp: new Date().toLocaleTimeString(),
      type,
      message
    };
    setLogs((prev) => [...prev, newLog]);
  };

  const handlePositionChange = (pos: Coordinate) => {
    setLastPos(currentPos);
    setCurrentPos(pos);
  };

  const handleAddFavorite = (name: string, pos: Coordinate) => {
    const newFav: FavoriteLocation = {
      id: Math.random().toString(),
      name,
      lat: pos.lat,
      lng: pos.lng,
      createdAt: new Date().toLocaleString()
    };
    setFavorites((prev) => [newFav, ...prev]);
    addLog(`成功將 [${name}] 加至我的最愛`, 'success');
  };

  const handleRemoveFavorite = (id: string) => {
    setFavorites((prev) => prev.filter((f) => f.id !== id));
  };

  const handleSelectFavorite = (fav: FavoriteLocation) => {
    handlePositionChange({ lat: fav.lat, lng: fav.lng });
  };

  const handleAddWaypoint = (pos: Coordinate) => {
    if (waypoints.length >= 10) {
      addLog('路徑規畫上限為 10 個節點！', 'warning');
      return;
    }
    const newWp: Waypoint = {
      id: Math.random().toString(),
      lat: pos.lat,
      lng: pos.lng,
      name: `節點 ${waypoints.length + 1}`
    };
    setWaypoints((prev) => [...prev, newWp]);
  };

  const handleRemoveWaypoint = (index: number) => {
    setWaypoints((prev) => {
      const copy = [...prev];
      copy.splice(index, 1);
      // Re-index names
      return copy.map((wp, idx) => ({
        ...wp,
        name: `節點 ${idx + 1}`
      }));
    });
  };

  const handleClearWaypoints = () => {
    setWaypoints([]);
  };

  // Prepopulate famous Pokemon Go coordinate hotspot presets
  const handleAddDefaultHotspots = () => {
    const defaultHotspots: FavoriteLocation[] = [
      {
        id: 'h1',
        name: '台北大安森林公園 (Daan Park)',
        lat: 25.029658,
        lng: 121.535564,
        description: '台灣著名抓寶聖地，巢穴產地',
        createdAt: new Date().toLocaleString()
      },
      {
        id: 'h2',
        name: '舊金山 39 號碼頭 (Pier 39 SF)',
        lat: 37.808942,
        lng: -122.409747,
        description: '全球最密集補給站景點，櫻花常開',
        createdAt: new Date().toLocaleString()
      },
      {
        id: 'h3',
        name: '西班牙 薩拉戈薩 (Zaragoza)',
        lat: 41.661119,
        lng: -0.893547,
        description: '補給站極度密集，快速升級首選',
        createdAt: new Date().toLocaleString()
      },
      {
        id: 'h4',
        name: '東京 澀谷十字路口 (Shibuya)',
        lat: 35.659482,
        lng: 139.700553,
        description: '日本超高密度道館戰，團體戰熱點',
        createdAt: new Date().toLocaleString()
      },
      {
        id: 'h5',
        name: '悉尼 環形碼頭 (Sydney Circular Quay)',
        lat: -33.861785,
        lng: 151.210775,
        description: '澳洲限定版抓寶聖地，水系巢穴',
        createdAt: new Date().toLocaleString()
      }
    ];

    setFavorites((prev) => {
      // Avoid duplicate defaults
      const filtered = defaultHotspots.filter(
        (dh) => !prev.some((p) => Math.abs(p.lat - dh.lat) < 0.0001 && Math.abs(p.lng - dh.lng) < 0.0001)
      );
      return [...filtered, ...prev];
    });
    addLog('成功加載全台與全球熱門抓寶座標推薦！', 'success');
  };

  // ONE-CLICK AUTO WALK 10 TIMES FOR BEGINNERS
  const handleOneClickDaanParkRoute = () => {
    // 10 beautiful points around Daan Forest Park in Taipei
    const daanParkRoute: Coordinate[] = [
      { lat: 25.033325, lng: 121.535316 }, // Northwest Corner
      { lat: 25.033350, lng: 121.538500 }, // North Middle
      { lat: 25.033380, lng: 121.543000 }, // Northeast Corner
      { lat: 25.030000, lng: 121.543050 }, // East Middle
      { lat: 25.026361, lng: 121.543093 }, // Southeast Corner
      { lat: 25.026200, lng: 121.539000 }, // South Middle
      { lat: 25.026117, lng: 121.535181 }, // Southwest Corner
      { lat: 25.029000, lng: 121.535100 }, // West Middle 1
      { lat: 25.031000, lng: 121.535200 }, // West Middle 2
      { lat: 25.032500, lng: 121.535250 }  // West Middle 3
    ];

    // Format as Waypoints list
    const formattedWaypoints: Waypoint[] = daanParkRoute.map((coord, idx) => ({
      id: `daan-wp-${idx}`,
      lat: coord.lat,
      lng: coord.lng,
      name: `大安公園環路點 ${idx + 1}`
    }));

    setWaypoints(formattedWaypoints);
    setCurrentPos(daanParkRoute[0]);
    setIsAutoWalking(true);
    addLog('✨ 已自動載入大安森林公園經典補給路線，並已為您啟動自動模擬散步中 (時速 9 km/h)！您可隨時由下方控制台暫停或調整！', 'success');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Premium Navigation Header */}
      <header className="border-b border-slate-900 bg-slate-900/45 backdrop-blur-md px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4 sticky top-0 z-[1010]">
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-tr from-blue-600 to-emerald-500 p-2.5 rounded-xl shadow-lg shadow-blue-500/10">
            <Compass className="w-5 h-5 text-white animate-spin-slow" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold tracking-tight text-white">PGS 虛擬 GPS 定位大師</h1>
              <span className="bg-blue-950 text-blue-400 text-[10px] px-2 py-0.5 rounded-full border border-blue-500/20 font-bold tracking-wider">
                V3.5 WEB 體驗版
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">專為寶可夢/PGS玩家設計的「簡易版」虛擬定位與走路模擬器</p>
          </div>
        </div>

        {/* Mode Selector Toggle */}
        <div className="flex items-center gap-2 bg-slate-900 p-1 rounded-lg border border-slate-800">
          <button
            onClick={() => setIsSimpleMode(true)}
            className={`px-3 py-1.5 rounded-md text-xs font-bold transition flex items-center gap-1 ${
              isSimpleMode ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            🌟 簡易新手模式
          </button>
          <button
            onClick={() => setIsSimpleMode(false)}
            className={`px-3 py-1.5 rounded-md text-xs font-bold transition flex items-center gap-1 ${
              !isSimpleMode ? 'bg-slate-800 text-white border border-slate-700' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            ⚙️ 專業玩家模式
          </button>
        </div>
      </header>

      {/* Main Content Dashboard layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 lg:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6">
        
        {/* LEFT COLUMN: Controls & Setup */}
        <div className="lg:col-span-4 flex flex-col gap-5 lg:max-h-[calc(100vh-120px)] overflow-y-auto pr-0 lg:pr-1">
          
          {/* BEGINNER INSTRUCTION BOX */}
          {isSimpleMode && (
            <div className="bg-gradient-to-br from-indigo-950/70 to-slate-900 border-2 border-indigo-500/30 rounded-xl p-5 shadow-xl flex flex-col gap-3 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />
              <h3 className="text-sm font-bold text-indigo-300 flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-amber-400 fill-amber-400" />
                新手 1 秒「一鍵走路」！
              </h3>
              
              <div className="flex flex-col gap-2.5 text-xs text-slate-300 leading-relaxed">
                <p className="flex items-start gap-1.5">
                  <span className="bg-indigo-900/80 text-indigo-300 w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] flex-shrink-0 mt-0.5">1</span>
                  <span><strong>一鍵自動走路：</strong> 點擊下方超大按鈕，角色會<strong>立刻</strong>在大安森林公園自動巡邏走 10 次！</span>
                </p>
                <p className="flex items-start gap-1.5">
                  <span className="bg-indigo-900/80 text-indigo-300 w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] flex-shrink-0 mt-0.5">2</span>
                  <span><strong>圓盤搖桿微調：</strong> 拖動下面的圓形虛擬搖桿，角色就會朝指定方向走路。</span>
                </p>
                <p className="flex items-start gap-1.5">
                  <span className="bg-indigo-900/80 text-indigo-300 w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] flex-shrink-0 mt-0.5">3</span>
                  <span><strong>地圖點擊瞬移：</strong> 直接在地圖上任何地方點擊，角色就會一秒瞬間移動過去！</span>
                </p>
              </div>

              {/* Big Magic Button with custom subtle pulse animation */}
              <button
                onClick={handleOneClickDaanParkRoute}
                className="w-full mt-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-2 text-xs active:scale-95 transition shadow-lg shadow-indigo-600/30 animate-pulse border border-indigo-400/20"
              >
                ✨ 點我！一鍵大安森林公園「立刻開始走路」
              </button>
            </div>
          )}

          {/* Simple Mode / Pro Mode adaptive display of panels */}
          {isSimpleMode ? (
            <>
              {/* Simple Walk Mode Control Box */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col gap-4 shadow-xl">
                <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-blue-400" />
                  自動走路控制台
                </h3>
                
                {/* Route controls */}
                <RoutePlanner
                  currentPos={currentPos}
                  onPositionChange={handlePositionChange}
                  waypoints={waypoints}
                  onAddWaypoint={handleAddWaypoint}
                  onRemoveWaypoint={handleRemoveWaypoint}
                  onClearWaypoints={handleClearWaypoints}
                  speed={speed}
                  addLog={addLog}
                  isAutoWalking={isAutoWalking}
                  setIsAutoWalking={setIsAutoWalking}
                />
              </div>

              {/* Simple Joystick Panel */}
              <Joystick
                currentPos={currentPos}
                onPositionChange={handlePositionChange}
                speed={speed}
                onSpeedChange={setSpeed}
                movementMode={movementMode}
                onMovementModeToggle={setMovementMode}
                addLog={addLog}
              />

              {/* Quick Preset Hotspots (Simplifies favorites for users) */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col gap-4 shadow-xl">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                    <Heart className="w-4 h-4 text-rose-500 fill-rose-500" />
                    台灣與全球最愛熱點
                  </h3>
                  {favorites.length === 0 && (
                    <button
                      onClick={handleAddDefaultHotspots}
                      className="text-[11px] text-blue-400 hover:underline font-bold"
                    >
                      載入推薦
                    </button>
                  )}
                </div>

                {favorites.length === 0 ? (
                  <button
                    onClick={handleAddDefaultHotspots}
                    className="w-full bg-slate-950 border border-slate-800 hover:bg-slate-900 text-xs text-slate-300 py-3 rounded-lg flex items-center justify-center gap-2 transition"
                  >
                    🌍 點此一鍵載入全台熱門抓寶熱點 (含大安公園)
                  </button>
                ) : (
                  <FavoritesList
                    favorites={favorites}
                    onSelectFavorite={handleSelectFavorite}
                    onRemoveFavorite={handleRemoveFavorite}
                    onAddDefaultHotspots={handleAddDefaultHotspots}
                    addLog={addLog}
                  />
                )}
              </div>
            </>
          ) : (
            <>
              {/* Full Pro Mode Panels (All items listed) */}
              <Joystick
                currentPos={currentPos}
                onPositionChange={handlePositionChange}
                speed={speed}
                onSpeedChange={setSpeed}
                movementMode={movementMode}
                onMovementModeToggle={setMovementMode}
                addLog={addLog}
              />

              <RoutePlanner
                currentPos={currentPos}
                onPositionChange={handlePositionChange}
                waypoints={waypoints}
                onAddWaypoint={handleAddWaypoint}
                onRemoveWaypoint={handleRemoveWaypoint}
                onClearWaypoints={handleClearWaypoints}
                speed={speed}
                addLog={addLog}
                isAutoWalking={isAutoWalking}
                setIsAutoWalking={setIsAutoWalking}
              />

              <FavoritesList
                favorites={favorites}
                onSelectFavorite={handleSelectFavorite}
                onRemoveFavorite={handleRemoveFavorite}
                onAddDefaultHotspots={handleAddDefaultHotspots}
                addLog={addLog}
              />
            </>
          )}

          {/* HOW TO INSTALL TO MOBILE GUIDE (手機安裝與使用說明) */}
          <div className="bg-slate-900 border border-slate-850 rounded-xl p-5 flex flex-col gap-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                <Smartphone className="w-4 h-4 text-emerald-400" />
                手機安裝與 APK 製作指南 📲
              </h3>
            </div>
            
            <div className="text-xs text-slate-400 flex flex-col gap-3 leading-relaxed">
              {/* Option A: PWA */}
              <div className="bg-gradient-to-r from-emerald-950/40 to-slate-950 p-3.5 rounded-lg border border-emerald-900/30">
                <p className="font-semibold text-emerald-400 mb-1 flex items-center gap-1">
                  <span>📱 方法一：免下載！1秒加入手機桌面 (推薦)</span>
                  <span className="bg-emerald-950 text-emerald-400 text-[9px] px-1.5 py-0.2 rounded font-bold">極快</span>
                </p>
                <p className="mb-2 text-slate-300 text-[11px]">這個網頁已完美支援 <strong>PWA (全螢幕 App 模式)</strong>。加入桌面後即可像真正的 App 一樣沒有上方網址列，全螢幕爽玩！</p>
                
                <div className="bg-slate-900/60 p-2 rounded text-[11px] text-slate-300 flex flex-col gap-1.5 border border-slate-800">
                  <p><strong>💡 蘋果 iOS (Safari)：</strong></p>
                  <ol className="list-decimal pl-4 space-y-0.5 text-slate-400">
                    <li>使用 Safari 開啟本網址</li>
                    <li>點擊瀏覽器下方的 <strong className="text-white">「分享 (Share)」</strong> 按鈕</li>
                    <li>滑動選單並點選 <strong className="text-emerald-400">「加入主畫面 (Add to Home Screen)」</strong></li>
                  </ol>
                  <p className="mt-1"><strong>💡 安卓 Android (Chrome)：</strong></p>
                  <ol className="list-decimal pl-4 space-y-0.5 text-slate-400">
                    <li>使用 Chrome 開啟本網址</li>
                    <li>點擊右上角 <strong className="text-white">「三個點」</strong> 選單</li>
                    <li>點選 <strong className="text-emerald-400">「安裝應用程式」</strong> 或 <strong className="text-emerald-400">「加入主畫面」</strong></li>
                  </ol>
                </div>
              </div>

              {/* Option B: Capacitor APK build guide */}
              <div className="bg-gradient-to-r from-blue-950/40 to-slate-950 p-3.5 rounded-lg border border-blue-900/30">
                <p className="font-semibold text-blue-400 mb-1 flex items-center gap-1">
                  <span>📦 方法二：如何將此專案打包成「真實 APK」檔？</span>
                </p>
                <p className="mb-2 text-slate-300 text-[11px]">由於網頁環境無法直接下載編譯好的 <code>.apk</code>，但您可以點擊右上角<strong>「設定/導出專案」</strong>下載 ZIP 原始碼後，在自己電腦只需 4 步即可生成真正的 APK 檔：</p>
                
                <div className="bg-slate-900/60 p-2.5 rounded font-mono text-[10px] text-slate-300 flex flex-col gap-2 border border-slate-800">
                  <div>
                    <span className="text-blue-400 font-bold">Step 1. 解壓縮並安裝核心：</span>
                    <pre className="bg-slate-950 p-1.5 rounded mt-1 overflow-x-auto text-slate-400 select-all">
npm install @capacitor/core @capacitor/cli</pre>
                  </div>
                  <div>
                    <span className="text-blue-400 font-bold">Step 2. 初始化專案：</span>
                    <pre className="bg-slate-950 p-1.5 rounded mt-1 overflow-x-auto text-slate-400 select-all">
npx cap init "PGS Spoofer" "com.pgs.spoofer" --web-dir=dist</pre>
                  </div>
                  <div>
                    <span className="text-blue-400 font-bold">Step 3. 建立 Android 平台：</span>
                    <pre className="bg-slate-950 p-1.5 rounded mt-1 overflow-x-auto text-slate-400 select-all">
npm run build
npm install @capacitor/android
npx cap add android</pre>
                  </div>
                  <div>
                    <span className="text-blue-400 font-bold">Step 4. 編譯成安裝包 (.apk)：</span>
                    <pre className="bg-slate-950 p-1.5 rounded mt-1 overflow-x-auto text-slate-400 select-all">
npx cap open android</pre>
                    <p className="mt-1 text-[9px] text-slate-400 font-sans leading-normal">此命令會自動幫您用 <strong>Android Studio</strong> 打開此專案，直接點擊頂部選單的 <strong>"Build &gt; Build Bundle(s) / APK(s) &gt; Build APK"</strong> 即可 1 秒打包出您專屬的安卓安裝包！</p>
                  </div>
                </div>
              </div>

              {/* Spoofing logic sync warning */}
              <div className="bg-slate-950 p-2.5 rounded border border-slate-850">
                <p className="font-semibold text-white mb-1 flex items-center gap-1 text-[11px]">
                  <span>🛠️ 真實手機虛擬定位 (PGS / 寶可夢) 如何同步？</span>
                </p>
                <p className="text-[11px] text-slate-400">當您在手機遊玩寶可夢時，若要讓手機系統 GPS 聽從此地圖控制：</p>
                <ol className="list-decimal pl-4 text-slate-400 text-[11px] mt-1 space-y-1">
                  <li>請在 Android 手機的「設定 &gt; 關於手機 &gt; 點擊版本號碼 7 次」開啟<strong>開發者選項</strong>。</li>
                  <li>在「開發者選項」中找到並點擊 <strong className="text-slate-300">「選取模擬位置應用程式」</strong>，並選擇您的 Mock GPS App (例如 GPS JoyStick / Fake GPS)。</li>
                  <li>將此網頁中的經緯度座標一鍵複製輸入，即可完美與手機遊戲內的位置同步抓寶！</li>
                </ol>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Interactive Map & Telemetry Logger */}
        <div className="lg:col-span-8 flex flex-col gap-5 min-h-[500px] lg:h-full">
          {/* Map Section */}
          <div className="flex-1">
            <MapContainer
              currentPos={currentPos}
              onPositionChange={handlePositionChange}
              waypoints={waypoints}
              onAddWaypoint={handleAddWaypoint}
              onRemoveWaypoint={handleRemoveWaypoint}
              favorites={favorites}
              onAddFavorite={handleAddFavorite}
              isAutoWalking={isAutoWalking}
              addLog={addLog}
            />
          </div>

          {/* Telemetry and logs section */}
          <div className="h-auto">
            <TelemetryPanel
              currentPos={currentPos}
              lastPos={lastPos}
              speed={speed}
              movementMode={movementMode}
              isAutoWalking={isAutoWalking}
              logs={logs}
              onClearLogs={() => setLogs([])}
              addLog={addLog}
            />
          </div>
        </div>
      </main>

      {/* Footer copyright */}
      <footer className="border-t border-slate-900 bg-slate-950 py-4 px-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-2">
          <p>© 2026 PGS GPS Spoofer Web-Overlay SDK. 本應用僅供技術模擬開發與地理資訊教學測試使用。</p>
          <div className="flex gap-4">
            <a href="#help" onClick={() => addLog('💡 提示：點擊右上角的「一鍵大安森林公園自動走」按鈕，可以立刻開始預設的十點走路！', 'info')} className="hover:text-slate-300 transition flex items-center gap-1">
              <HelpCircle className="w-3.5 h-3.5 text-blue-500" />
              使用指南
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

