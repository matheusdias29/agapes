import { Platform } from 'react-native';

// Production endpoint (VPS)
const PROD = 'https://srv847337.hstgr.cloud:3003';

// Optional local endpoint for web dev (if you run a local server)
const DEV_WEB = 'https://srv847337.hstgr.cloud:3003';

// Allow overriding via Expo env var EXPO_PUBLIC_API_BASE
const ENV_BASE = typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_API_BASE;

export const API_BASE = ENV_BASE
  ? ENV_BASE
  : Platform.OS === 'web'
  ? DEV_WEB
  : PROD;

export const buildUrl = (path: string) => `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;