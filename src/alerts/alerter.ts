/**
 * 告警机制
 * 实现压力超阈值告警，支持控制台输出和 WebSocket 推送
 */

import { WebSocket } from 'ws';
import { DepartmentWorkload, Alert } from '../types.js';
import { getConfig } from '../config.js';
import { getPressureLevel, getPressureLevelText } from '../analyzer/pressure-calculator.js';

interface ThrottleEntry {
  lastAlertTime: number;
  lastAlertLevel: 'high' | 'critical';
}

export class Alerter {
  private throttleMap: Map<string, ThrottleEntry> = new Map();
  private throttleWindowMs: number = 30 * 60 * 1000; // 30 minutes
  private wsClient: WebSocket | null = null;
  private wsEndpoint: string | null = null;

  constructor(throttleWindowMs?: number) {
    if (throttleWindowMs) {
      this.throttleWindowMs = throttleWindowMs;
    }
  }

  /**
   * 连接到 WebSocket 服务器
   */
  async connectWebSocket(endpoint: string): Promise<void> {
    this.wsEndpoint = endpoint;
    try {
      this.wsClient = new WebSocket(endpoint);
      this.wsClient.on('open', () => {
        console.log(`[Alerter] WebSocket connected to ${endpoint}`);
      });
      this.wsClient.on('error', (error: Error) => {
        console.warn(`[Alerter] WebSocket error:`, error.message);
        this.wsClient = null;
      });
      this.wsClient.on('close', () => {
        console.log(`[Alerter] WebSocket disconnected`);
        this.wsClient = null;
      });
    } catch (error) {
      console.warn(`[Alerter] Failed to connect WebSocket:`, error);
    }
  }

  /**
   * 关闭 WebSocket 连接
   */
  closeWebSocket(): void {
    if (this.wsClient) {
      this.wsClient.close();
      this.wsClient = null;
    }
  }

  /**
   * 推送告警到 WebSocket
   */
  private pushToWebSocket(alert: Alert): void {
    if (this.wsClient && this.wsClient.readyState === WebSocket.OPEN) {
      try {
        this.wsClient.send(JSON.stringify({
          type: 'alert',
          data: alert
        }));
      } catch (error) {
        console.warn(`[Alerter] Failed to send WebSocket message:`, error);
      }
    }
  }

  /**
   * 生成告警消息
   */
  private generateAlertMessage(workload: DepartmentWorkload, level: 'high' | 'critical'): string {
    const levelText = level === 'critical' ? '危急' : '高';
    const pressureText = getPressureLevelText(getPressureLevel(workload.pressureIndex));
    return `[${levelText}压告警] ${workload.departmentName} 压力指数 ${workload.pressureIndex.toFixed(2)} (${pressureText})`;
  }

  /**
   * 检查是否应该发送告警（节流）
   */
  private shouldAlert(departmentId: string, level: 'high' | 'critical'): boolean {
    const now = Date.now();
    const key = `${departmentId}:${level}`;
    const entry = this.throttleMap.get(key);

    if (!entry) {
      this.throttleMap.set(key, { lastAlertTime: now, lastAlertLevel: level });
      return true;
    }

    if (now - entry.lastAlertTime >= this.throttleWindowMs) {
      this.throttleMap.set(key, { lastAlertTime: now, lastAlertLevel: level });
      return true;
    }

    return false;
  }

  /**
   * 检查所有科室工作负载，生成告警
   */
  check(workloads: DepartmentWorkload[]): Alert[] {
    const config = getConfig();
    const alerts: Alert[] = [];

    for (const workload of workloads) {
      const level = getPressureLevel(workload.pressureIndex);

      // 只对 high 和 critical 级别告警
      if (level !== 'high' && level !== 'critical') {
        continue;
      }

      const alertLevel = level as 'high' | 'critical';

      // 检查是否应该发送告警（节流）
      if (!this.shouldAlert(workload.departmentId, alertLevel)) {
        continue;
      }

      const alert: Alert = {
        departmentId: workload.departmentId,
        departmentName: workload.departmentName,
        level: alertLevel,
        message: this.generateAlertMessage(workload, alertLevel),
        timestamp: new Date()
      };

      alerts.push(alert);

      // 输出告警
      if (alertLevel === 'critical') {
        console.error(`[Alerter] ${alert.message}`);
      } else {
        console.warn(`[Alerter] ${alert.message}`);
      }

      // 推送到 WebSocket
      if (this.wsEndpoint) {
        this.pushToWebSocket(alert);
      }
    }

    return alerts;
  }

  /**
   * 手动触发告警（用于测试）
   */
  triggerAlert(workload: DepartmentWorkload, level: 'high' | 'critical'): Alert | null {
    if (!this.shouldAlert(workload.departmentId, level)) {
      return null;
    }

    const alert: Alert = {
      departmentId: workload.departmentId,
      departmentName: workload.departmentName,
      level,
      message: this.generateAlertMessage(workload, level),
      timestamp: new Date()
    };

    if (level === 'critical') {
      console.error(`[Alerter] ${alert.message}`);
    } else {
      console.warn(`[Alerter] ${alert.message}`);
    }

    if (this.wsEndpoint) {
      this.pushToWebSocket(alert);
    }

    return alert;
  }

  /**
   * 清除节流记录（用于测试）
   */
  clearThrottle(): void {
    this.throttleMap.clear();
  }
}