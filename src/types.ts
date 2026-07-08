/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Coordinate {
  lat: number;
  lng: number;
}

export interface FavoriteLocation {
  id: string;
  name: string;
  lat: number;
  lng: number;
  description?: string;
  createdAt: string;
}

export interface Waypoint {
  id: string;
  lat: number;
  lng: number;
  name: string;
}

export interface RouteSettings {
  waypoints: Waypoint[];
  speed: number; // in km/h
  loopCount: number; // target loop count (e.g. 10 times)
  currentLoop: number; // current active loop index
  status: 'idle' | 'walking' | 'paused' | 'completed';
  currentWaypointIndex: number;
}

export type MovementMode = 'walk' | 'run';

export interface LogMessage {
  id: string;
  timestamp: string;
  type: 'info' | 'success' | 'warning' | 'error' | 'gps';
  message: string;
}
