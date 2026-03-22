import { config } from 'dotenv';

// Load environment variables from .env file
config();

export interface Config {
  port: number;
  hisEndpoint: string;
  dataRefreshInterval: number; // in milliseconds
  alertThreshold: number;
  cacheTtl: number; // cache TTL in milliseconds
  historyRetentionDays: number;
  wsEndpoint?: string; // WebSocket endpoint for alerts
}

function getEnv(key: string, defaultValue?: string): string {
  return process.env[key] ?? defaultValue ?? '';
}

function getEnvNumber(key: string, defaultValue?: number): number {
  const value = process.env[key];
  if (value !== undefined) {
    const parsed = Number(value);
    if (!isNaN(parsed)) {
      return parsed;
    }
  }
  if (defaultValue !== undefined) {
    return defaultValue;
  }
  throw new Error(`Environment variable ${key} is required and must be a number`);
}

export function loadConfig(): Config {
  return {
    port: getEnvNumber('PORT', 3000),
    hisEndpoint: getEnv('HIS_API_ENDPOINT', ''),
    dataRefreshInterval: getEnvNumber('DATA_REFRESH_INTERVAL', 300000), // 5 minutes
    alertThreshold: getEnvNumber('ALERT_THRESHOLD', 0.8),
    cacheTtl: getEnvNumber('CACHE_TTL', 60000), // 1 minute
    historyRetentionDays: getEnvNumber('HISTORY_RETENTION_DAYS', 90),
    wsEndpoint: getEnv('WS_ENDPOINT', undefined) || undefined,
  };
}

// Validate required environment variables
export function validateConfig(config: Config): void {
  const errors: string[] = [];

  if (config.port <= 0 || config.port > 65535) {
    errors.push('PORT must be a valid port number (1-65535)');
  }

  if (config.dataRefreshInterval < 10000) {
    errors.push('DATA_REFRESH_INTERVAL must be at least 10000ms (10 seconds)');
  }

  if (config.alertThreshold < 0 || config.alertThreshold > 1) {
    errors.push('ALERT_THRESHOLD must be between 0 and 1');
  }

  if (config.cacheTtl < 1000) {
    errors.push('CACHE_TTL must be at least 1000ms (1 second)');
  }

  if (config.historyRetentionDays < 1) {
    errors.push('HISTORY_RETENTION_DAYS must be at least 1');
  }

  if (errors.length > 0) {
    throw new Error(`Configuration validation failed:\n${errors.join('\n')}`);
  }
}

// Singleton config instance
let configInstance: Config | null = null;

export function getConfig(): Config {
  if (!configInstance) {
    configInstance = loadConfig();
    validateConfig(configInstance);
  }
  return configInstance;
}
