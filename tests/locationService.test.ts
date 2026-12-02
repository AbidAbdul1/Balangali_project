import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  detectLaptopLocation,
  detectClientConnectionType,
  isMobileCellularISP,
  isVpnOrProxyISP,
} from '../src/utils/locationService.ts';

const originalNavigatorDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
const originalFetch = globalThis.fetch;

function mockNavigator(value: Record<string, any>) {
  Object.defineProperty(globalThis, 'navigator', {
    value,
    configurable: true,
    writable: true,
  });
}

function restoreGlobals() {
  if (originalNavigatorDescriptor) {
    Object.defineProperty(globalThis, 'navigator', originalNavigatorDescriptor);
  }
  globalThis.fetch = originalFetch;
}

function makeJsonResponse(payload: unknown, ok = true, status = 200): Response {
  return {
    ok,
    status,
    json: async () => payload,
  } as unknown as Response;
}

describe('detectLaptopLocation() under simulated network & sensor conditions', () => {
  beforeEach(() => {
    restoreGlobals();
  });

  afterEach(() => {
    restoreGlobals();
  });

  it('1. Mock Offline Mode: returns offline default hub immediately without network fetches', async () => {
    let fetchCalls = 0;
    globalThis.fetch = (async () => {
      fetchCalls++;
      throw new Error('Should not call fetch while offline');
    }) as typeof fetch;

    mockNavigator({
      onLine: false,
      geolocation: undefined,
    });

    const result = await detectLaptopLocation();

    assert.equal(fetchCalls, 0);
    assert.equal(result.detectionMethod, 'default-hub');
    assert.equal(result.connectionType, 'offline');
    assert.equal(result.locationQuality, 'Unknown');
    assert.equal(result.accuracyQuality, 'approximate');
    assert.equal(result.accuracyMeters, 50000);
    assert.equal(result.city, 'Hyderabad');
    assert.match(result.statusNote || '', /offline/i);
  });

  it('2. Mock High-Accuracy Fix: locks immediately via watchPosition (<=10m) and reverse geocodes street details', async () => {
    let reverseCalledUrl = '';
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.startsWith('/api/geocode/reverse')) {
        reverseCalledUrl = url;
        return makeJsonResponse({
          success: true,
          name: 'MG Road, Labbipet, Vijayawada, Andhra Pradesh',
          road: 'MG Road',
          neighbourhood: 'Labbipet',
          city: 'Vijayawada',
          state: 'Andhra Pradesh',
          country: 'India',
          postcode: '520010',
        });
      }
      return makeJsonResponse({ success: false }, false, 404);
    }) as typeof fetch;

    let clearedWatchId: number | null = null;
    mockNavigator({
      onLine: true,
      connection: { type: 'wifi' },
      permissions: {
        query: async () => ({ state: 'granted' }),
      },
      geolocation: {
        watchPosition: (success: PositionCallback) => {
          queueMicrotask(() => {
            success({
              coords: {
                latitude: 16.5062,
                longitude: 80.648,
                accuracy: 8,
                altitude: null,
                altitudeAccuracy: null,
                heading: null,
                speed: null,
                toJSON() {
                  return this;
                },
              },
              timestamp: Date.now(),
              toJSON() {
                return this;
              },
            } as GeolocationPosition);
          });
          return 42;
        },
        clearWatch: (id: number) => {
          clearedWatchId = id;
        },
        getCurrentPosition: () => {
          throw new Error('Should not fall back to getCurrentPosition on <=10m lock');
        },
      },
    });

    const result = await detectLaptopLocation();

    assert.equal(clearedWatchId, 42);
    assert.ok(reverseCalledUrl.includes('latitude=16.5062'));
    assert.equal(result.detectionMethod, 'windows-location-service');
    assert.equal(result.detectionMethodLabel, 'Windows Location Services API');
    assert.equal(result.accuracyMeters, 8);
    assert.equal(result.accuracyQuality, 'exact');
    assert.equal(result.locationQuality, 'Precise');
    assert.equal(result.permissionStatus, 'granted');
    assert.equal(result.connectionType, 'wifi');
    assert.equal(result.city, 'Vijayawada');
    assert.equal(result.road, 'MG Road');
  });

  it('3. Mock Moderate Wi-Fi Triangulation: classifies >100m accuracy as Wi-Fi Router Triangulation', async () => {
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.startsWith('/api/geocode/reverse')) {
        return makeJsonResponse({
          success: true,
          name: 'Banjara Hills, Hyderabad, Telangana',
          city: 'Hyderabad',
          state: 'Telangana',
          country: 'India',
        });
      }
      return makeJsonResponse({ success: false }, false, 404);
    }) as typeof fetch;

    mockNavigator({
      onLine: true,
      connection: { type: 'ethernet' },
      permissions: {
        query: async () => ({ state: 'granted' }),
      },
      geolocation: {
        getCurrentPosition: (success: PositionCallback) => {
          success({
            coords: {
              latitude: 17.4156,
              longitude: 78.4347,
              accuracy: 240,
            },
            timestamp: Date.now(),
          } as GeolocationPosition);
        },
      },
    });

    const result = await detectLaptopLocation();

    assert.equal(result.detectionMethod, 'wifi-triangulation');
    assert.equal(result.detectionMethodLabel, 'Wi-Fi Router Triangulation');
    assert.equal(result.accuracyMeters, 240);
    assert.equal(result.accuracyQuality, 'moderate');
    assert.equal(result.locationQuality, 'Approximate');
    assert.equal(result.connectionType, 'ethernet');
    assert.equal(result.city, 'Hyderabad');
  });

  it('4. Mock Coarse Public IP Fallback (Permission Denied + Cellular Hotspot ISP): flags coarse estimate & cellular hotspot', async () => {
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === '/api/geocode/google-locate') {
        return makeJsonResponse({ success: false }, false, 503);
      }
      if (url === 'https://ipwho.is/') {
        return makeJsonResponse({
          success: true,
          ip: '49.37.120.11',
          city: 'Visakhapatnam',
          region: 'Andhra Pradesh',
          country: 'India',
          latitude: 17.6868,
          longitude: 83.2185,
          connection: {
            isp: 'Reliance Jio Infocomm Limited',
            org: 'Jio Cellular Gateway',
          },
        });
      }
      return makeJsonResponse({ success: false }, false, 404);
    }) as typeof fetch;

    mockNavigator({
      onLine: true,
      permissions: {
        query: async () => ({ state: 'denied' }),
      },
      geolocation: {
        getCurrentPosition: (_success: PositionCallback, error?: PositionErrorCallback) => {
          error?.({ code: 1, message: 'User denied Geolocation' } as GeolocationPositionError);
        },
      },
    });

    const result = await detectLaptopLocation();

    assert.equal(result.detectionMethod, 'ip-geolocation-estimate');
    assert.equal(result.accuracyQuality, 'coarse');
    assert.equal(result.locationQuality, 'Approximate');
    assert.equal(result.accuracyMeters, 25000);
    assert.equal(result.permissionStatus, 'denied');
    assert.equal(result.isCellularHotspot, true);
    assert.equal(result.isVPNOrProxy, false);
    assert.equal(result.connectionType, 'mobile-hotspot');
    assert.equal(result.city, 'Visakhapatnam');
    assert.match(result.statusNote || '', /permission was denied/i);
  });

  it('5. Mock Coarse IP with VPN Exit Node: flags VPN/Proxy accurately', async () => {
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === '/api/geocode/google-locate') {
        return makeJsonResponse({ success: false }, false, 503);
      }
      if (url === 'https://ipwho.is/') {
        return makeJsonResponse({
          success: true,
          ip: '185.220.101.1',
          city: 'Frankfurt',
          region: 'Hesse',
          country: 'Germany',
          latitude: 50.1109,
          longitude: 8.6821,
          connection: {
            isp: 'NordVPN Frankfurt Relay',
            org: 'Nord Security VPN',
          },
        });
      }
      return makeJsonResponse({ success: false }, false, 404);
    }) as typeof fetch;

    mockNavigator({
      onLine: true,
      geolocation: undefined,
    });

    const result = await detectLaptopLocation();

    assert.equal(result.detectionMethod, 'ip-geolocation-estimate');
    assert.equal(result.isVPNOrProxy, true);
    assert.equal(result.connectionType, 'vpn');
    assert.equal(result.city, 'Frankfurt');
    assert.match(result.statusNote || '', /VPN detected/i);
  });

  it('6. Mock Datacenter IP Rejection: ignores cloud datacenter IP and falls back to /api/geocode/ip', async () => {
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === '/api/geocode/google-locate') {
        return makeJsonResponse({ success: false }, false, 503);
      }
      if (url === 'https://ipwho.is/') {
        return makeJsonResponse({
          success: true,
          city: 'Taipei',
          region: 'Taipei',
          country: 'Taiwan',
          latitude: 25.033,
          longitude: 121.5654,
          connection: { org: 'Google Cloud LLC' },
        });
      }
      if (url === '/api/geocode/ip') {
        return makeJsonResponse({
          success: true,
          city: 'Bengaluru',
          region: 'Karnataka',
          country: 'India',
          latitude: 12.9716,
          longitude: 77.5946,
          name: 'Bengaluru, Karnataka, India',
        });
      }
      return makeJsonResponse({ success: false }, false, 404);
    }) as typeof fetch;

    mockNavigator({
      onLine: true,
      geolocation: undefined,
    });

    const result = await detectLaptopLocation();

    assert.equal(result.detectionMethod, 'ip-geolocation-estimate');
    assert.equal(result.detectionMethodLabel, 'Server IP Geolocation Fallback');
    assert.equal(result.city, 'Bengaluru');
    assert.equal(result.accuracyMeters, 30000);
  });

  it('7. Helper classifiers: ISP, VPN, and client connection type checks', () => {
    assert.equal(isMobileCellularISP('Bharti Airtel Ltd'), true);
    assert.equal(isMobileCellularISP('ACT Fibernet Broadband'), false);
    assert.equal(isVpnOrProxyISP('Mullvad VPN Services'), true);
    assert.equal(isVpnOrProxyISP('Local Fiber Broadband'), false);

    mockNavigator({ onLine: false });
    assert.equal(detectClientConnectionType(), 'offline');

    mockNavigator({ onLine: true, connection: { type: 'cellular' } });
    assert.equal(detectClientConnectionType(), 'mobile-hotspot');
  });

  it('8. Offline Service Worker integrity: caches app shell, map tiles, and saved itineraries', () => {
    const swPath = path.resolve(process.cwd(), 'public', 'sw.js');
    assert.ok(fs.existsSync(swPath), 'public/sw.js must exist');
    const swSource = fs.readFileSync(swPath, 'utf8');
    assert.match(swSource, /tile\.openstreetmap\.org/i, 'Service Worker should cache OpenStreetMap tiles');
    assert.match(swSource, /\/api\/saved-trips/i, 'Service Worker should cache saved itineraries');
    assert.match(swSource, /MAX_TILE_ENTRIES/i, 'Service Worker should enforce bounded tile cache size');
  });
});
