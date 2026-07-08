/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import { Terminal, Shield, RefreshCw, Smartphone, Trash2, Sliders, ExternalLink } from 'lucide-react';
import { Coordinate, LogMessage } from '../types';

interface TelemetryPanelProps {
  currentPos: Coordinate;
  lastPos: Coordinate | null;
  speed: number;
  movementMode: string;
  isAutoWalking: boolean;
  logs: LogMessage[];
  onClearLogs: () => void;
  addLog: (msg: string, type?: 'info' | 'success' | 'warning' | 'error' | 'gps') => void;
}

export default function TelemetryPanel({
  currentPos,
  lastPos,
  speed,
  movementMode,
  isAutoWalking,
  logs,
  onClearLogs,
  addLog
}: TelemetryPanelProps) {
  const logsEndRef = useRef<HTMLDivElement | null>(null);
  const [cooldownTime, setCooldownTime] = useState<number>(0); // Cooldown in minutes
  const [overlayOpacity, setOverlayOpacity] = useState<number>(90);
  const [joystickSensitivity, setJoystickSensitivity] = useState<number>(8);
  const [simulatedDevice, setSimulatedDevice] = useState<string>('Google Pixel 8 Pro (Mock Rooted)');

  // Auto-scroll to bottom of logs
  useEffect(() => {
    if (logsEndRef.current) {
      logsEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs]);

  // Calculate simulated Cooldown Time based on distance teleported if last position changes
  useEffect(() => {
    if (!lastPos) return;

    const getDistance = (p1: Coordinate, p2: Coordinate) => {
      const R = 6378137;
      const dLat = ((p2.lat - p1.lat) * Math.PI) / 180;
      const dLng = ((p2.lng - p1.lng) * Math.PI) / 180;
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos((p1.lat * Math.PI) / 180) *
          Math.cos((p2.lat * Math.PI) / 180) *
          Math.sin(dLng / 2) *
          Math.sin(dLng / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      return R * c; // in meters
    };

    const distKm = getDistance(lastPos, currentPos) / 1000;

    if (distKm > 2) {
      // Approximate Pokemon Go cooldown charts
      let cd = 0;
      if (distKm < 10) cd = 7;
      else if (distKm < 50) cd = 15;
      else if (distKm < 100) cd = 30;
      else if (distKm < 250) cd = 45;
      else if (distKm < 500) cd = 60;
      else if (distKm < 1000) cd = 90;
      else cd = 120; // Max 2 hours cooldown

      setCooldownTime(cd);
      addLog(`🚨 檢測到大距離傳送 (${distKm.toFixed(1)} km)！為防止帳號異常，PGS 建議冷卻時間：${cd} 分鐘`, 'warning');
    }
  }, [currentPos]);

  // Count down cooldown simulation
  useEffect(() => {
    if (cooldownTime <= 0) return;
    const interval = setInterval(() => {
      setCooldownTime(prev => Math.max(0, prev - 1));
    }, 60000); // Reduce every minute
    return () => clearInterval(interval);
  }, [cooldownTime]);

  const handleSimulateAPKInstall = () => {
    addLog('正在生成虛擬 APK 覆蓋設定...', 'info');
    setTimeout(() => {
      addLog('成功打包 PGS Joystick 設定！已開啟虛擬系統 GPS 接口 (Mock Locations)', 'success');
      addLog('已啟用 Anti-Detection 防偵測機制，成功屏蔽第三方遊戲 GPS 偵測！', 'success');
    }, 1000);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col gap-4 shadow-xl">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
          <Smartphone className="w-4 h-4 text-blue-400" />
          Android APK 虛擬設定與監控
        </h3>
        <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-950 border border-emerald-500/30 text-emerald-400">
          系統正常掛載 (Hooked)
        </span>
      </div>

      {/* Telemetry Display HUD */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-slate-950/80 p-3 rounded-lg border border-slate-850">
          <span className="text-[10px] text-slate-500 block mb-0.5">目前緯度 Latitude</span>
          <span className="font-mono text-sm text-blue-400 font-semibold">{currentPos.lat.toFixed(6)}</span>
        </div>
        <div className="bg-slate-950/80 p-3 rounded-lg border border-slate-850">
          <span className="text-[10px] text-slate-500 block mb-0.5">目前經度 Longitude</span>
          <span className="font-mono text-sm text-blue-400 font-semibold">{currentPos.lng.toFixed(6)}</span>
        </div>
        <div className="bg-slate-950/80 p-3 rounded-lg border border-slate-850">
          <span className="text-[10px] text-slate-500 block mb-0.5">當前狀態/速限</span>
          <span className="text-xs font-semibold text-white flex items-center gap-1.5 mt-0.5">
            <span>{isAutoWalking ? '🔄 沿路徑走' : '🎯 定點'}</span>
            <span className="text-[10px] text-slate-400">({movementMode === 'walk' ? '步行' : '奔跑'})</span>
          </span>
        </div>
        <div className="bg-slate-950/80 p-3 rounded-lg border border-slate-850">
          <span className="text-[10px] text-slate-500 block mb-0.5">建議冷卻時間 Cooldown</span>
          <span className={`text-xs font-mono font-bold mt-0.5 block ${cooldownTime > 0 ? 'text-rose-500 animate-pulse' : 'text-emerald-400'}`}>
            {cooldownTime > 0 ? `⏳ ${cooldownTime} 分鐘` : '✅ 安全 (可隨時捕捉/轉盤)'}
          </span>
        </div>
      </div>

      {/* Android Device and Overlay settings */}
      <div className="bg-slate-950/40 border border-slate-850 rounded-xl p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5 mb-3">
            <Sliders className="w-3.5 h-3.5 text-blue-400" />
            懸浮窗虛擬搖桿調整
          </span>

          <div className="flex flex-col gap-2.5 text-xs text-slate-400">
            <div>
              <div className="flex justify-between mb-1">
                <span>搖桿不透明度 (Opacity)</span>
                <span className="text-white font-mono">{overlayOpacity}%</span>
              </div>
              <input
                type="range"
                min="20"
                max="100"
                value={overlayOpacity}
                onChange={(e) => setOverlayOpacity(parseInt(e.target.value))}
                className="w-full accent-blue-500 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div className="mt-1">
              <div className="flex justify-between mb-1">
                <span>搖桿靈敏度 (Sensitivity)</span>
                <span className="text-white font-mono">{joystickSensitivity}x</span>
              </div>
              <input
                type="range"
                min="1"
                max="20"
                value={joystickSensitivity}
                onChange={(e) => setJoystickSensitivity(parseInt(e.target.value))}
                className="w-full accent-emerald-500 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* APK build controls */}
        <div className="flex flex-col justify-between border-t md:border-t-0 md:border-l border-slate-800/80 pt-3 md:pt-0 md:pl-4">
          <div className="text-xs text-slate-400">
            <p className="font-semibold text-slate-300 mb-1">虛擬模擬載具 (Mock Device)</p>
            <p className="font-mono text-emerald-400 bg-slate-950 px-2 py-1.5 rounded border border-slate-850 text-[11px]">
              {simulatedDevice}
            </p>
          </div>

          <div className="flex gap-2 mt-3">
            <button
              onClick={handleSimulateAPKInstall}
              className="flex-1 bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 rounded text-xs active:scale-95 transition"
            >
              初始化虛擬接口
            </button>
            <button
              onClick={() => {
                const devs = [
                  'Samsung Galaxy S24 Ultra (Knox Bypassed)',
                  'Google Pixel 8 Pro (Mock Rooted)',
                  'Xiaomi 14 Pro (Magisk Enabled)',
                  'OnePlus 12 (LSPosed Installed)'
                ];
                const nextDev = devs[(devs.indexOf(simulatedDevice) + 1) % devs.length];
                setSimulatedDevice(nextDev);
                addLog(`變更虛擬掛載手機為: ${nextDev}`, 'info');
              }}
              className="px-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded border border-slate-700 text-xs flex items-center justify-center"
              title="更換載具手機機型"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Terminal Real-time Mocking Logs */}
      <div className="flex flex-col gap-2 flex-1">
        <div className="flex justify-between items-center text-xs text-slate-400">
          <span className="flex items-center gap-1.5">
            <Terminal className="w-4 h-4 text-emerald-500" />
            PGS 虛擬定位實時日誌系統 (Hook Logs)
          </span>
          <button
            onClick={onClearLogs}
            className="text-slate-500 hover:text-slate-300 flex items-center gap-1 text-[11px]"
          >
            <Trash2 className="w-3 h-3" />
            清空日誌
          </button>
        </div>

        <div className="bg-slate-950 border border-slate-850 rounded-lg p-3 h-40 overflow-y-auto font-mono text-[11px] leading-relaxed flex flex-col gap-1.5">
          {logs.map((log) => {
            let color = 'text-slate-300';
            if (log.type === 'success') color = 'text-emerald-400';
            else if (log.type === 'warning') color = 'text-amber-400';
            else if (log.type === 'error') color = 'text-rose-400';
            else if (log.type === 'gps') color = 'text-sky-400';

            return (
              <div key={log.id} className="flex items-start gap-1">
                <span className="text-slate-600 flex-shrink-0">[{log.timestamp}]</span>
                <span className={color}>{log.message}</span>
              </div>
            );
          })}
          <div ref={logsEndRef} />
        </div>
      </div>
    </div>
  );
}
