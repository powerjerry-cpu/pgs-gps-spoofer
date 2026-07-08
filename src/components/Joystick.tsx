/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Shield, Navigation, Compass, AlertCircle, RefreshCw } from 'lucide-react';
import { Coordinate, MovementMode } from '../types';

interface JoystickProps {
  currentPos: Coordinate;
  onPositionChange: (pos: Coordinate) => void;
  speed: number; // in km/h
  onSpeedChange: (speed: number) => void;
  movementMode: MovementMode;
  onMovementModeToggle: (mode: MovementMode) => void;
  addLog: (msg: string, type?: 'info' | 'success' | 'warning' | 'error' | 'gps') => void;
}

export default function Joystick({
  currentPos,
  onPositionChange,
  speed,
  onSpeedChange,
  movementMode,
  onMovementModeToggle,
  addLog
}: JoystickProps) {
  const [isHolding, setIsHolding] = useState<string | null>(null);
  const holdIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Speed Presets
  const speedPresets = {
    walk: 9, // km/h (standard fast walk / hatch speed)
    run: 24, // km/h (standard run speed)
    jog: 12, // km/h
    car: 60, // km/h
  };

  // Keyboard WASD/Arrow Keys movement
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Avoid firing when typing in input boxes
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA'
      ) {
        return;
      }

      let direction: string | null = null;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        direction = 'N';
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        direction = 'S';
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        direction = 'W';
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        direction = 'E';
      }

      if (direction && !isHolding) {
        setIsHolding(direction);
        moveStep(direction);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const keys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd', 'W', 'A', 'S', 'D'];
      if (keys.includes(e.key)) {
        setIsHolding(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [currentPos, speed]);

  // Handle continuous movement when button/joystick is pressed
  useEffect(() => {
    if (isHolding) {
      // Clear any existing interval
      if (holdIntervalRef.current) clearInterval(holdIntervalRef.current);

      holdIntervalRef.current = setInterval(() => {
        moveStep(isHolding);
      }, 150); // Move every 150ms while holding
    } else {
      if (holdIntervalRef.current) {
        clearInterval(holdIntervalRef.current);
        holdIntervalRef.current = null;
      }
    }

    return () => {
      if (holdIntervalRef.current) clearInterval(holdIntervalRef.current);
    };
  }, [isHolding, currentPos, speed]);

  // Formula to calculate and move a step
  const moveStep = (direction: string) => {
    // interval is 150ms, so speed calculation:
    // speed is in km/h. Distance traveled in 150ms:
    const metersPerSec = speed / 3.6;
    const intervalSec = 0.15; // 150ms
    const distanceMeters = metersPerSec * intervalSec;

    const R = 6378137; // Earth's Radius
    const dLat = (distanceMeters * Math.cos(getAngle(direction))) / R * (180 / Math.PI);
    const dLng = (distanceMeters * Math.sin(getAngle(direction))) / (R * Math.cos(currentPos.lat * Math.PI / 180)) * (180 / Math.PI);

    const nextLat = parseFloat((currentPos.lat + dLat).toFixed(6));
    const nextLng = parseFloat((currentPos.lng + dLng).toFixed(6));

    onPositionChange({ lat: nextLat, lng: nextLng });
  };

  const getAngle = (direction: string): number => {
    switch (direction) {
      case 'N': return 0;
      case 'NE': return Math.PI / 4;
      case 'E': return Math.PI / 2;
      case 'SE': return 3 * Math.PI / 4;
      case 'S': return Math.PI;
      case 'SW': return 5 * Math.PI / 4;
      case 'W': return 3 * Math.PI / 2;
      case 'NW': return 7 * Math.PI / 4;
      default: return 0;
    }
  };

  // Switch between Walking and Running modes (走路與跑路開關切換)
  const handleToggleMode = (mode: MovementMode) => {
    onMovementModeToggle(mode);
    const targetSpeed = mode === 'walk' ? speedPresets.walk : speedPresets.run;
    onSpeedChange(targetSpeed);
    addLog(`切換移動狀態為 [${mode === 'walk' ? '走路🚶' : '跑路🏃'}]，模擬時速調至 ${targetSpeed} km/h`, 'info');
  };

  const handleManualSpeedInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value) || 0;
    onSpeedChange(val);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col gap-4 shadow-xl">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
          <Compass className="w-4 h-4 text-emerald-400" />
          PGS 虛擬搖桿搖桿器
        </h3>
        <span className="bg-slate-950 px-2 py-0.5 rounded text-[10px] font-mono text-emerald-400 flex items-center gap-1 border border-emerald-500/30">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          KEYBOARD ENABLED
        </span>
      </div>

      {/* Speed Slider & Toggles */}
      <div className="bg-slate-950/80 border border-slate-800/80 rounded-lg p-3.5">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs text-slate-400 font-medium">模擬移動速率</span>
          <span className="text-xs font-bold font-mono text-blue-400">{speed} <span className="text-[10px] text-slate-500 font-normal">km/h</span></span>
        </div>

        {/* Speed Slider */}
        <input
          type="range"
          min="1"
          max="120"
          value={speed}
          onChange={(e) => onSpeedChange(parseFloat(e.target.value))}
          className="w-full accent-blue-500 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer mb-4"
        />

        {/* Walk / Run Swiper Toggle (開關切換) */}
        <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-900 rounded-lg border border-slate-800 mb-3">
          <button
            onClick={() => handleToggleMode('walk')}
            className={`py-1.5 rounded text-xs font-semibold flex items-center justify-center gap-1 transition ${
              movementMode === 'walk'
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <span>🚶 走路模式</span>
            {movementMode === 'walk' && <span className="text-[10px] bg-blue-500 px-1 rounded">ON</span>}
          </button>
          <button
            onClick={() => handleToggleMode('run')}
            className={`py-1.5 rounded text-xs font-semibold flex items-center justify-center gap-1 transition ${
              movementMode === 'run'
                ? 'bg-amber-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <span>🏃 跑路模式</span>
            {movementMode === 'run' && <span className="text-[10px] bg-amber-500 px-1 rounded">ON</span>}
          </button>
        </div>

        {/* Custom Presets Buttons */}
        <div className="flex gap-1 justify-between">
          <button
            onClick={() => {
              onSpeedChange(speedPresets.walk);
              addLog(`微調時速：${speedPresets.walk} km/h (散步)`, 'info');
            }}
            className="flex-1 bg-slate-900 border border-slate-800 text-[10px] text-slate-300 py-1 rounded hover:bg-slate-800 hover:border-slate-700 transition"
          >
            🚶 {speedPresets.walk}km/h
          </button>
          <button
            onClick={() => {
              onSpeedChange(speedPresets.jog);
              addLog(`微調時速：${speedPresets.jog} km/h (慢跑)`, 'info');
            }}
            className="flex-1 bg-slate-900 border border-slate-800 text-[10px] text-slate-300 py-1 rounded hover:bg-slate-800 hover:border-slate-700 transition"
          >
            🏃 {speedPresets.jog}km/h
          </button>
          <button
            onClick={() => {
              onSpeedChange(speedPresets.run);
              addLog(`微調時速：${speedPresets.run} km/h (衝刺)`, 'info');
            }}
            className="flex-1 bg-slate-900 border border-slate-800 text-[10px] text-slate-300 py-1 rounded hover:bg-slate-800 hover:border-slate-700 transition"
          >
            🐎 {speedPresets.run}km/h
          </button>
          <button
            onClick={() => {
              onSpeedChange(speedPresets.car);
              addLog(`微調時速：${speedPresets.car} km/h (車載)`, 'info');
            }}
            className="flex-1 bg-slate-900 border border-slate-800 text-[10px] text-slate-300 py-1 rounded hover:bg-slate-800 hover:border-slate-700 transition"
          >
            🚗 {speedPresets.car}km/h
          </button>
        </div>
      </div>

      {/* Joystick Visual Pad */}
      <div className="flex flex-col items-center justify-center p-3 py-4 bg-slate-950/40 rounded-xl border border-slate-850">
        <p className="text-[10px] text-slate-500 mb-3 text-center">
          滑鼠按住方向鈕或使用鍵盤 <span className="font-mono text-slate-300 bg-slate-900 px-1 py-0.5 rounded border border-slate-800">W / A / S / D</span> 進行即時方向模擬
        </p>

        {/* Joystick Wheel Grid */}
        <div className="relative w-40 h-40 bg-slate-950 rounded-full border border-slate-850 flex items-center justify-center shadow-inner group">
          
          {/* Compass labels */}
          <span className="absolute top-1 text-[9px] font-semibold text-slate-600">N</span>
          <span className="absolute bottom-1 text-[9px] font-semibold text-slate-600">S</span>
          <span className="absolute left-2 text-[9px] font-semibold text-slate-600">W</span>
          <span className="absolute right-2 text-[9px] font-semibold text-slate-600">E</span>

          {/* North Direction */}
          <button
            onMouseDown={() => setIsHolding('N')}
            onMouseUp={() => setIsHolding(null)}
            onMouseLeave={() => setIsHolding(null)}
            onTouchStart={() => setIsHolding('N')}
            onTouchEnd={() => setIsHolding(null)}
            className={`absolute top-2 w-10 h-10 flex items-center justify-center rounded-lg transition-all ${
              isHolding === 'N' ? 'bg-blue-600 text-white scale-90' : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            ▲
          </button>

          {/* South Direction */}
          <button
            onMouseDown={() => setIsHolding('S')}
            onMouseUp={() => setIsHolding(null)}
            onMouseLeave={() => setIsHolding(null)}
            onTouchStart={() => setIsHolding('S')}
            onTouchEnd={() => setIsHolding(null)}
            className={`absolute bottom-2 w-10 h-10 flex items-center justify-center rounded-lg transition-all ${
              isHolding === 'S' ? 'bg-blue-600 text-white scale-90' : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            ▼
          </button>

          {/* West Direction */}
          <button
            onMouseDown={() => setIsHolding('W')}
            onMouseUp={() => setIsHolding(null)}
            onMouseLeave={() => setIsHolding(null)}
            onTouchStart={() => setIsHolding('W')}
            onTouchEnd={() => setIsHolding(null)}
            className={`absolute left-2 w-10 h-10 flex items-center justify-center rounded-lg transition-all ${
              isHolding === 'W' ? 'bg-blue-600 text-white scale-90' : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            ◀
          </button>

          {/* East Direction */}
          <button
            onMouseDown={() => setIsHolding('E')}
            onMouseUp={() => setIsHolding(null)}
            onMouseLeave={() => setIsHolding(null)}
            onTouchStart={() => setIsHolding('E')}
            onTouchEnd={() => setIsHolding(null)}
            className={`absolute right-2 w-10 h-10 flex items-center justify-center rounded-lg transition-all ${
              isHolding === 'E' ? 'bg-blue-600 text-white scale-90' : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            ▶
          </button>

          {/* Central Joy Knob */}
          <div className={`w-14 h-14 rounded-full bg-gradient-to-br from-slate-800 to-slate-900 border-2 ${isHolding ? 'border-blue-500 shadow-[0_0_12px_rgba(59,130,246,0.3)] scale-95' : 'border-slate-700'} shadow-lg flex items-center justify-center transition-all duration-150`}>
            <div className={`w-3.5 h-3.5 rounded-full ${isHolding ? 'bg-blue-500 animate-pulse' : 'bg-slate-500'} transition-all`} />
          </div>

          {/* Diagonal Guides */}
          <button
            onMouseDown={() => setIsHolding('NW')}
            onMouseUp={() => setIsHolding(null)}
            onMouseLeave={() => setIsHolding(null)}
            className="absolute top-6 left-6 text-[10px] text-slate-600 hover:text-white p-1 hover:bg-slate-900 rounded"
          >
            ↖
          </button>
          <button
            onMouseDown={() => setIsHolding('NE')}
            onMouseUp={() => setIsHolding(null)}
            onMouseLeave={() => setIsHolding(null)}
            className="absolute top-6 right-6 text-[10px] text-slate-600 hover:text-white p-1 hover:bg-slate-900 rounded"
          >
            ↗
          </button>
          <button
            onMouseDown={() => setIsHolding('SW')}
            onMouseUp={() => setIsHolding(null)}
            onMouseLeave={() => setIsHolding(null)}
            className="absolute bottom-6 left-6 text-[10px] text-slate-600 hover:text-white p-1 hover:bg-slate-900 rounded"
          >
            ↙
          </button>
          <button
            onMouseDown={() => setIsHolding('SE')}
            onMouseUp={() => setIsHolding(null)}
            onMouseLeave={() => setIsHolding(null)}
            className="absolute bottom-6 right-6 text-[10px] text-slate-600 hover:text-white p-1 hover:bg-slate-900 rounded"
          >
            ↘
          </button>
        </div>
      </div>

      {/* Quick Coordinate Teleport */}
      <div className="bg-slate-950/50 rounded-lg p-3 border border-slate-850">
        <span className="text-[11px] text-slate-400 font-semibold block mb-2">手動經緯度定位跳躍</span>
        <div className="grid grid-cols-2 gap-2 mb-2">
          <div>
            <label className="text-[9px] text-slate-500 block">緯度 Latitude</label>
            <input
              type="number"
              step="0.000001"
              value={currentPos.lat}
              onChange={(e) => onPositionChange({ ...currentPos, lat: parseFloat(e.target.value) || 0 })}
              className="w-full bg-slate-900 border border-slate-850 text-xs font-mono rounded px-2 py-1 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="text-[9px] text-slate-500 block">經度 Longitude</label>
            <input
              type="number"
              step="0.000001"
              value={currentPos.lng}
              onChange={(e) => onPositionChange({ ...currentPos, lng: parseFloat(e.target.value) || 0 })}
              className="w-full bg-slate-900 border border-slate-850 text-xs font-mono rounded px-2 py-1 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
