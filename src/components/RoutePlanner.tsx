/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import { Route, Play, Pause, Square, Trash2, MapPin, Plus, Copy, Save, Share2, Compass } from 'lucide-react';
import { Coordinate, Waypoint, RouteSettings } from '../types';

interface RoutePlannerProps {
  currentPos: Coordinate;
  onPositionChange: (pos: Coordinate) => void;
  waypoints: Waypoint[];
  onAddWaypoint: (pos: Coordinate) => void;
  onRemoveWaypoint: (index: number) => void;
  onClearWaypoints: () => void;
  speed: number; // in km/h
  addLog: (msg: string, type?: 'info' | 'success' | 'warning' | 'error' | 'gps') => void;
  isAutoWalking: boolean;
  setIsAutoWalking: (walking: boolean) => void;
}

export default function RoutePlanner({
  currentPos,
  onPositionChange,
  waypoints,
  onAddWaypoint,
  onRemoveWaypoint,
  onClearWaypoints,
  speed,
  addLog,
  isAutoWalking,
  setIsAutoWalking
}: RoutePlannerProps) {
  const [loopTarget, setLoopTarget] = useState<number>(10); // Standard 10 loops
  const [currentLoop, setCurrentLoop] = useState<number>(1);
  const [activeWpIndex, setActiveWpIndex] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  
  // Stats variables
  const [totalDistance, setTotalDistance] = useState<number>(0); // in meters
  const [distanceTraveled, setDistanceTraveled] = useState<number>(0); // in meters

  const walkTimerRef = useRef<NodeJS.Timeout | null>(null);
  const currentPosRef = useRef<Coordinate>(currentPos);

  // Sync current pos ref
  useEffect(() => {
    currentPosRef.current = currentPos;
  }, [currentPos]);

  // Calculate total distance of current waypoint path
  useEffect(() => {
    if (waypoints.length < 2) {
      setTotalDistance(0);
      return;
    }

    let dist = 0;
    for (let i = 0; i < waypoints.length - 1; i++) {
      dist += getDistanceBetween(waypoints[i], waypoints[i + 1]);
    }
    // Add loop closing distance (if looping back to starting point)
    dist += getDistanceBetween(waypoints[waypoints.length - 1], waypoints[0]);
    setTotalDistance(dist);
  }, [waypoints]);

  // Haversine formula to get distance in meters between two points
  const getDistanceBetween = (p1: { lat: number; lng: number }, p2: { lat: number; lng: number }): number => {
    const R = 6378137; // Earth radius in meters
    const dLat = ((p2.lat - p1.lat) * Math.PI) / 180;
    const dLng = ((p2.lng - p1.lng) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((p1.lat * Math.PI) / 180) *
        Math.cos((p2.lat * Math.PI) / 180) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  // Start walking routine
  const startAutoWalk = () => {
    if (waypoints.length < 2) {
      addLog('啟動失敗: 規劃路徑至少需要 2 個以上的節點！', 'error');
      return;
    }

    setIsAutoWalking(true);
    setIsPaused(false);
    setCurrentLoop(1);
    setActiveWpIndex(0);
    setDistanceTraveled(0);

    addLog(`開始模擬 10 次走路路徑迴圈！目標循環次數: ${loopTarget} 次, 總長度: ${(totalDistance / 1000).toFixed(2)} km`, 'success');
    
    // Teleport to starting waypoint to begin walk cleanly
    onPositionChange({ lat: waypoints[0].lat, lng: waypoints[0].lng });

    runWalkStep(0, 1);
  };

  // Main walk interval step runner
  const runWalkStep = (targetWpIdx: number, loopIndex: number) => {
    if (walkTimerRef.current) clearInterval(walkTimerRef.current);

    let currentWp = waypoints[targetWpIdx];
    let nextWpIdx = (targetWpIdx + 1) % waypoints.length;
    let nextWp = waypoints[nextWpIdx];

    // If we completed a loop (we are going back to index 0, meaning we just completed the route)
    if (nextWpIdx === 0 && targetWpIdx === waypoints.length - 1) {
      addLog(`第 ${loopIndex} 次路徑循環模擬完成！`, 'success');
    }

    addLog(`[迴圈 ${loopIndex}/${loopTarget}] 正在走往 節點 ${nextWpIdx + 1} (${nextWp.name || '無標籤'})`, 'info');

    const updateFrequency = 200; // Update state every 200ms

    walkTimerRef.current = setInterval(() => {
      const cPos = currentPosRef.current;
      const metersPerSec = speed / 3.6;
      const distancePerStep = metersPerSec * (updateFrequency / 1000); // Distance moved in 200ms

      const distanceToNext = getDistanceBetween(cPos, nextWp);

      if (distanceToNext <= distancePerStep) {
        // We reached the target waypoint!
        onPositionChange({ lat: nextWp.lat, lng: nextWp.lng });
        
        // Accumulate distance
        setDistanceTraveled(prev => prev + distanceToNext);

        // Advance to next waypoint
        if (nextWpIdx === 0) {
          // Completed one full loop
          const nextLoop = loopIndex + 1;
          if (nextLoop > loopTarget) {
            // Finished all loops!
            stopAutoWalk();
            addLog(`恭喜！已完成全部 ${loopTarget} 次自動走路路徑模擬！`, 'success');
          } else {
            setCurrentLoop(nextLoop);
            setActiveWpIndex(0);
            clearInterval(walkTimerRef.current!);
            runWalkStep(0, nextLoop);
          }
        } else {
          setActiveWpIndex(nextWpIdx);
          clearInterval(walkTimerRef.current!);
          runWalkStep(nextWpIdx, loopIndex);
        }
      } else {
        // Calculate partial step towards next waypoint
        const bearing = Math.atan2(
          nextWp.lng - cPos.lng,
          nextWp.lat - cPos.lat
        );

        const dLat = (distancePerStep * Math.cos(bearing)) / 111111; // Approx 111,111 meters per lat degree
        const dLng = (distancePerStep * Math.sin(bearing)) / (111111 * Math.cos(cPos.lat * Math.PI / 180));

        const newLat = parseFloat((cPos.lat + dLat).toFixed(6));
        const newLng = parseFloat((cPos.lng + dLng).toFixed(6));

        onPositionChange({ lat: newLat, lng: newLng });
        setDistanceTraveled(prev => prev + distancePerStep);
      }
    }, updateFrequency);
  };

  const pauseAutoWalk = () => {
    if (walkTimerRef.current) {
      clearInterval(walkTimerRef.current);
      walkTimerRef.current = null;
    }
    setIsPaused(true);
    addLog('自動路徑走路已暫停', 'warning');
  };

  const resumeAutoWalk = () => {
    setIsPaused(false);
    addLog('繼續自動路徑走路', 'info');
    runWalkStep(activeWpIndex, currentLoop);
  };

  const stopAutoWalk = () => {
    if (walkTimerRef.current) {
      clearInterval(walkTimerRef.current);
      walkTimerRef.current = null;
    }
    setIsAutoWalking(false);
    setIsPaused(false);
    setCurrentLoop(1);
    setActiveWpIndex(0);
    setDistanceTraveled(0);
    addLog('自動走路路徑已手動停止並重設', 'warning');
  };

  // Auto clean timer on unmount and listen to external triggers for isAutoWalking
  useEffect(() => {
    if (isAutoWalking) {
      if (!walkTimerRef.current && !isPaused && waypoints.length >= 2) {
        setIsPaused(false);
        setCurrentLoop(1);
        setActiveWpIndex(0);
        setDistanceTraveled(0);
        
        // Wait briefly for state updates to settle, then begin walking
        const t = setTimeout(() => {
          onPositionChange({ lat: waypoints[0].lat, lng: waypoints[0].lng });
          runWalkStep(0, 1);
        }, 100);
        
        return () => clearTimeout(t);
      }
    } else {
      if (walkTimerRef.current) {
        clearInterval(walkTimerRef.current);
        walkTimerRef.current = null;
      }
    }
  }, [isAutoWalking, waypoints.length]);

  useEffect(() => {
    return () => {
      if (walkTimerRef.current) clearInterval(walkTimerRef.current);
    };
  }, []);

  const handleAddCurrentNode = () => {
    if (waypoints.length >= 10) {
      addLog('節點已達上限: 自訂路徑點上限為 10 個！', 'warning');
      return;
    }
    onAddWaypoint(currentPos);
    addLog(`新增路徑點 ${waypoints.length + 1}: Lat ${currentPos.lat}, Lng ${currentPos.lng}`, 'success');
  };

  // Generate a GPX file for the simulated path
  const exportRouteGPX = () => {
    if (waypoints.length === 0) {
      addLog('導出失敗: 目前尚未規劃路徑！', 'error');
      return;
    }

    let gpxContent = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="PGS_GPS_Simulator" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata>
    <name>PGS Spoof Route</name>
    <desc>Simulated 10-Loop walking route exported from web client</desc>
  </metadata>
  <rte>
    <name>Spoof Path</name>
`;

    waypoints.forEach((wp) => {
      gpxContent += `    <rtept lat="${wp.lat}" lon="${wp.lng}">
      <name>${wp.name}</name>
    </rtept>
`;
    });

    gpxContent += `  </rte>
</gpx>`;

    const blob = new Blob([gpxContent], { type: 'application/gpx+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pgs_route_${waypoints.length}wps.gpx`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    addLog(`成功導出 GPX 軌跡檔 (${waypoints.length} 個節點)`, 'success');
  };

  // Get percentage of overall route completion
  const overallProgressPercent = totalDistance > 0 
    ? Math.min(100, Math.round(((distanceTraveled) / (totalDistance * loopTarget)) * 100))
    : 0;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col gap-4 shadow-xl">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
          <Route className="w-4 h-4 text-blue-400" />
          10點自訂走路路徑規劃
        </h3>
        <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-blue-950 border border-blue-500/30 text-blue-400">
          {waypoints.length} / 10 節點
        </span>
      </div>

      {/* Control Buttons */}
      <div className="bg-slate-950/80 rounded-lg p-3.5 border border-slate-850/60">
        {!isAutoWalking ? (
          <div className="flex gap-2">
            <button
              onClick={startAutoWalk}
              disabled={waypoints.length < 2}
              className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 px-4 rounded-lg flex items-center justify-center gap-2 text-xs active:scale-95 transition shadow-lg shadow-emerald-600/10 disabled:opacity-50 disabled:pointer-events-none"
            >
              <Play className="w-4 h-4 fill-white" />
              開始自動模擬走路 ({loopTarget}次迴圈)
            </button>
            <button
              onClick={handleAddCurrentNode}
              disabled={waypoints.length >= 10}
              className="bg-slate-800 hover:bg-slate-700 text-white py-2.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1"
              title="新增目前座標為路徑節點"
            >
              <Plus className="w-4 h-4" />
              新增此點
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {/* Status Telemetry */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-slate-900/80 p-2 rounded border border-slate-800">
                <span className="text-[10px] text-slate-500 block">當前迴圈進度</span>
                <span className="font-semibold text-white">第 {currentLoop} 次 / 共 {loopTarget} 次</span>
              </div>
              <div className="bg-slate-900/80 p-2 rounded border border-slate-800">
                <span className="text-[10px] text-slate-500 block">當前前進目標</span>
                <span className="font-semibold text-emerald-400">往節點 {((activeWpIndex + 1) % waypoints.length) + 1}</span>
              </div>
            </div>

            {/* Total progress bar */}
            <div>
              <div className="flex justify-between text-[10px] mb-1">
                <span className="text-slate-400 font-medium">總模擬路徑進度 ({overallProgressPercent}%)</span>
                <span className="font-mono text-blue-400">{(distanceTraveled / 1000).toFixed(2)} / {((totalDistance * loopTarget) / 1000).toFixed(2)} km</span>
              </div>
              <div className="w-full bg-slate-900 h-2.5 rounded-full overflow-hidden border border-slate-800">
                <div
                  className="bg-gradient-to-r from-blue-500 to-emerald-500 h-full transition-all duration-300"
                  style={{ width: `${overallProgressPercent}%` }}
                />
              </div>
            </div>

            {/* Active control panel */}
            <div className="flex gap-2">
              {isPaused ? (
                <button
                  onClick={resumeAutoWalk}
                  className="flex-1 bg-amber-600 hover:bg-amber-500 text-white font-semibold py-2 rounded-lg text-xs flex items-center justify-center gap-1.5 transition active:scale-95"
                >
                  <Play className="w-3.5 h-3.5 fill-white" />
                  繼續前進
                </button>
              ) : (
                <button
                  onClick={pauseAutoWalk}
                  className="flex-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold py-2 rounded-lg text-xs flex items-center justify-center gap-1.5 transition active:scale-95"
                >
                  <Pause className="w-3.5 h-3.5 fill-slate-950" />
                  暫停
                </button>
              )}
              <button
                onClick={stopAutoWalk}
                className="flex-1 bg-red-600 hover:bg-red-500 text-white font-semibold py-2 rounded-lg text-xs flex items-center justify-center gap-1.5 transition active:scale-95"
              >
                <Square className="w-3.5 h-3.5 fill-white" />
                停止並重設
              </button>
            </div>
          </div>
        )}

        {/* Set loops selector */}
        {!isAutoWalking && (
          <div className="mt-3 flex items-center justify-between gap-4 border-t border-slate-800 pt-3">
            <span className="text-xs text-slate-400">設定路徑重複行走次數 (預設10次)</span>
            <div className="flex items-center gap-1.5 bg-slate-900 rounded p-1 border border-slate-800">
              <button
                onClick={() => setLoopTarget(prev => Math.max(1, prev - 1))}
                className="w-6 h-6 text-slate-400 hover:text-white rounded hover:bg-slate-800 text-xs font-bold"
              >
                -
              </button>
              <input
                type="number"
                min="1"
                max="100"
                value={loopTarget}
                onChange={(e) => setLoopTarget(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-10 bg-transparent text-center font-bold text-xs text-white focus:outline-none"
              />
              <button
                onClick={() => setLoopTarget(prev => Math.min(100, prev + 1))}
                className="w-6 h-6 text-slate-400 hover:text-white rounded hover:bg-slate-800 text-xs font-bold"
              >
                +
              </button>
            </div>
          </div>
        )}
      </div>

      {/* List of active nodes */}
      <div className="flex-1 flex flex-col gap-2">
        <div className="flex justify-between items-center text-xs text-slate-400">
          <span>規劃路徑節點清單 (最多 10 個點)</span>
          {waypoints.length > 0 && !isAutoWalking && (
            <button
              onClick={() => {
                onClearWaypoints();
                addLog('已清除所有路徑規劃點', 'warning');
              }}
              className="text-red-400 hover:text-red-300 flex items-center gap-1 text-[11px]"
            >
              <Trash2 className="w-3 h-3" />
              清空
            </button>
          )}
        </div>

        {waypoints.length === 0 ? (
          <div className="border border-dashed border-slate-800 rounded-lg p-5 text-center text-xs text-slate-500 flex flex-col items-center justify-center gap-2">
            <MapPin className="w-6 h-6 text-slate-600 animate-bounce" />
            <p>地圖上尚未選取路徑節點。</p>
            <p className="text-[10px] text-slate-600">直接在上方地圖上點選或點擊下方按鈕以新增座標至路徑</p>
            <button
              onClick={handleAddCurrentNode}
              className="mt-1 text-blue-400 hover:text-blue-300 text-[11px] font-semibold border border-blue-500/20 px-2 py-1 rounded hover:bg-blue-950/40"
            >
              + 將目前位置加入起點
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-1.5 max-h-[180px] overflow-y-auto pr-1">
            {waypoints.map((wp, index) => (
              <div
                key={wp.id}
                className="bg-slate-950/40 hover:bg-slate-950/80 border border-slate-850 rounded p-2 flex items-center justify-between text-xs transition"
              >
                <div className="flex items-center gap-2 overflow-hidden">
                  <span className="w-5 h-5 flex-shrink-0 flex items-center justify-center rounded-full bg-slate-800 text-slate-400 text-[10px] font-bold">
                    {index + 1}
                  </span>
                  <div className="overflow-hidden">
                    <p className="font-semibold text-slate-300 truncate">
                      {wp.name || `路徑節點 ${index + 1}`}
                    </p>
                    <p className="text-[9px] font-mono text-slate-500 truncate">
                      Lat: {wp.lat.toFixed(5)}, Lng: {wp.lng.toFixed(5)}
                    </p>
                  </div>
                </div>

                {!isAutoWalking && (
                  <button
                    onClick={() => {
                      onRemoveWaypoint(index);
                      addLog(`已刪除路徑節點 ${index + 1}`, 'warning');
                    }}
                    className="text-slate-500 hover:text-red-400 p-1 rounded transition"
                    title="移除此節點"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Waypoint Helpers & Export */}
      {waypoints.length > 0 && (
        <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-slate-800">
          <button
            onClick={exportRouteGPX}
            className="bg-slate-950/60 hover:bg-slate-950 border border-slate-800 text-slate-300 py-1.5 rounded flex items-center justify-center gap-1 hover:border-slate-700 transition"
          >
            <Share2 className="w-3 h-3 text-blue-400" />
            導出 GPX 軌跡檔
          </button>
          <button
            onClick={() => {
              navigator.clipboard.writeText(JSON.stringify(waypoints.map(w => [w.lat, w.lng])));
              addLog('成功複製路徑座標 JSON 至剪貼簿！', 'success');
            }}
            className="bg-slate-950/60 hover:bg-slate-950 border border-slate-800 text-slate-300 py-1.5 rounded flex items-center justify-center gap-1 hover:border-slate-700 transition"
          >
            <Copy className="w-3 h-3 text-emerald-400" />
            複製路徑 JSON
          </button>
        </div>
      )}
    </div>
  );
}
