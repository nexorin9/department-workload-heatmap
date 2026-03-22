/**
 * 压力指数计算引擎
 * 算法：压力指数 = 0.25*挂号压力 + 0.25*候诊压力 + 0.20*床位压力 + 0.15*手术压力 + 0.15*等待时间压力
 */

import { DepartmentWorkload, PressureLevel } from '../types.js';

// 默认基准值配置
export interface PressureBaseline {
  registrationBaseline: number;    // 挂号基准值
  waitingBaseline: number;         // 候诊基准值
  bedBaseline: number;             // 床位占用基准值（比例）
  operationBaseline: number;        // 手术基准值
  waitTimeBaseline: number;        // 等待时间基准值（分钟）
}

export const DEFAULT_BASELINE: PressureBaseline = {
  registrationBaseline: 100,        // 每日平均挂号量
  waitingBaseline: 20,             // 候诊基准值
  bedBaseline: 0.85,               // 床位占用率基准（85%）
  operationBaseline: 10,           // 每日平均手术量
  waitTimeBaseline: 30,            // 平均等待时间基准（分钟）
};

/**
 * 计算单个维度的压力值
 * @param actual 实际值
 * @param baseline 基准值
 * @returns 压力值（实际值/基准值）
 */
function calculateDimensionPressure(actual: number, baseline: number): number {
  if (baseline === 0) return 0;
  return actual / baseline;
}

/**
 * 计算床位压力（基于床位占用率）
 * @param bedOccupancy 床位占用数
 * @param bedTotal 床位总数
 * @param baseline 床位占用率基准
 */
function calculateBedPressure(bedOccupancy: number, bedTotal: number, baseline: number): number {
  if (bedTotal === 0) return 0;
  const actualOccupancyRate = bedOccupancy / bedTotal;
  return actualOccupancyRate / baseline;
}

/**
 * 计算等待时间压力
 * @param avgWaitTime 平均等待时间
 * @param baseline 等待时间基准
 */
function calculateWaitTimePressure(avgWaitTime: number, baseline: number): number {
  // 等待时间越长，压力越大，使用指数增长
  if (avgWaitTime <= baseline) return 1;
  return Math.pow(avgWaitTime / baseline, 1.5);
}

/**
 * 计算压力指数
 * @param workload 科室工作量数据
 * @param baseline 基准值（可选，默认使用 DEFAULT_BASELINE）
 * @returns 压力指数（0-1+）
 */
export function calculatePressureIndex(
  workload: DepartmentWorkload,
  baseline: PressureBaseline = DEFAULT_BASELINE
): number {
  // 挂号压力（权重 0.25）
  const registrationPressure = calculateDimensionPressure(
    workload.registrationCount,
    baseline.registrationBaseline
  );

  // 候诊压力（权重 0.25）
  const waitingPressure = calculateDimensionPressure(
    workload.waitingCount,
    baseline.waitingBaseline
  );

  // 床位压力（权重 0.20）
  const bedPressure = calculateBedPressure(
    workload.bedOccupancy,
    workload.bedTotal,
    baseline.bedBaseline
  );

  // 手术压力（权重 0.15）
  const operationPressure = calculateDimensionPressure(
    workload.operationCount,
    baseline.operationBaseline
  );

  // 等待时间压力（权重 0.15）
  const waitTimePressure = calculateWaitTimePressure(
    workload.avgWaitTime,
    baseline.waitTimeBaseline
  );

  // 加权计算压力指数
  const pressureIndex =
    0.25 * registrationPressure +
    0.25 * waitingPressure +
    0.20 * bedPressure +
    0.15 * operationPressure +
    0.15 * waitTimePressure;

  return pressureIndex;
}

/**
 * 获取压力等级
 * @param index 压力指数
 * @returns 压力等级
 */
export function getPressureLevel(index: number): PressureLevel {
  if (index < 0.4) return 'low';
  if (index < 0.7) return 'medium';
  if (index < 1.0) return 'high';
  return 'critical';
}

/**
 * 获取压力等级对应的颜色（用于热力图）
 * @param level 压力等级
 * @returns 颜色代码
 */
export function getPressureColor(level: PressureLevel): string {
  const colors: Record<PressureLevel, string> = {
    low: '#4CAF50',
    medium: '#FFC107',
    high: '#FF9800',
    critical: '#F44336',
  };
  return colors[level];
}

/**
 * 获取压力等级对应的中文描述
 * @param level 压力等级
 * @returns 中文描述
 */
export function getPressureLevelText(level: PressureLevel): string {
  const texts: Record<PressureLevel, string> = {
    low: '正常',
    medium: '轻度',
    high: '高度',
    critical: '危急',
  };
  return texts[level];
}

/**
 * 压力计算器类
 */
export class PressureCalculator {
  private baseline: PressureBaseline;

  constructor(baseline?: PressureBaseline) {
    this.baseline = baseline ?? DEFAULT_BASELINE;
  }

  /**
   * 计算单个科室的压力指数
   */
  calculate(workload: DepartmentWorkload): number {
    return calculatePressureIndex(workload, this.baseline);
  }

  /**
   * 计算单个科室的压力等级
   */
  getLevel(workload: DepartmentWorkload): PressureLevel {
    const index = this.calculate(workload);
    return getPressureLevel(index);
  }

  /**
   * 批量计算多个科室的压力指数
   */
  calculateBatch(workloads: DepartmentWorkload[]): Map<string, number> {
    const results = new Map<string, number>();
    for (const workload of workloads) {
      results.set(workload.departmentId, this.calculate(workload));
    }
    return results;
  }

  /**
   * 批量计算压力等级
   */
  getLevelBatch(workloads: DepartmentWorkload[]): Map<string, PressureLevel> {
    const results = new Map<string, PressureLevel>();
    for (const workload of workloads) {
      results.set(workload.departmentId, this.getLevel(workload));
    }
    return results;
  }

  /**
   * 更新基准值
   */
  setBaseline(baseline: PressureBaseline): void {
    this.baseline = baseline;
  }

  /**
   * 获取当前基准值
   */
  getBaseline(): PressureBaseline {
    return { ...this.baseline };
  }
}
