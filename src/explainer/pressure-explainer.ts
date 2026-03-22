/**
 * 压力来源归因分析
 * 诊断各维度压力值，识别超过阈值的维度并归因
 */

import { DepartmentWorkload, PressureSource, PressureSourceType } from '../types.js';
import { PressureCalculator, DEFAULT_BASELINE } from '../analyzer/pressure-calculator.js';

// 压力维度阈值（超过此值认为是异常）
const PRESSURE_THRESHOLD = 1.2;

/**
 * 压力来源归因分析器
 */
export class PressureExplainer {
  private calculator: PressureCalculator;

  constructor() {
    this.calculator = new PressureCalculator();
  }

  /**
   * 分析科室工作量的压力来源
   * @param workload 科室工作量数据
   * @returns 压力来源列表
   */
  explain(workload: DepartmentWorkload): PressureSource[] {
    const sources: PressureSource[] = [];

    // 计算各维度压力值
    const registrationPressure = this.getRegistrationPressure(workload);
    const waitingPressure = this.getWaitingPressure(workload);
    const bedPressure = this.getBedPressure(workload);
    const operationPressure = this.getOperationPressure(workload);
    const waitTimePressure = this.getWaitTimePressure(workload);

    // 挂号压力异常 -> 病人激增
    if (registrationPressure > PRESSURE_THRESHOLD) {
      sources.push({
        type: 'patient_surge',
        severity: this.calculateSeverity(workload.registrationCount, DEFAULT_BASELINE.registrationBaseline),
        description: `挂号量异常偏高，当前${workload.registrationCount}人，远超基准值${DEFAULT_BASELINE.registrationBaseline}人`
      });
    }

    // 候诊压力异常 -> 病人激增（候诊积压）
    if (waitingPressure > PRESSURE_THRESHOLD) {
      sources.push({
        type: 'patient_surge',
        severity: this.calculateSeverity(workload.waitingCount, DEFAULT_BASELINE.waitingBaseline),
        description: `候诊量积压，当前${workload.waitingCount}人，超出基准值${DEFAULT_BASELINE.waitingBaseline}人`
      });
    }

    // 床位压力异常 -> 床位不足
    if (bedPressure > PRESSURE_THRESHOLD) {
      const occupancyRate = workload.bedTotal > 0 ? (workload.bedOccupancy / workload.bedTotal * 100).toFixed(1) : '0';
      sources.push({
        type: 'bed_shortage',
        severity: this.calculateBedSeverity(workload.bedOccupancy, workload.bedTotal),
        description: `床位占用率过高，当前${occupancyRate}%，超过基准${DEFAULT_BASELINE.bedBaseline * 100}%`
      });
    }

    // 手术压力异常 -> 可能与人员配置有关
    if (operationPressure > PRESSURE_THRESHOLD) {
      sources.push({
        type: 'staff_shortage',
        severity: this.calculateSeverity(workload.operationCount, DEFAULT_BASELINE.operationBaseline),
        description: `手术量激增，当前${workload.operationCount}台，超出基准${DEFAULT_BASELINE.operationBaseline}台`
      });
    }

    // 等待时间异常 -> 人员不足
    if (waitTimePressure > PRESSURE_THRESHOLD) {
      sources.push({
        type: 'staff_shortage',
        severity: this.calculateSeverity(workload.avgWaitTime, DEFAULT_BASELINE.waitTimeBaseline),
        description: `平均等待时间过长，当前${workload.avgWaitTime}分钟，超过基准${DEFAULT_BASELINE.waitTimeBaseline}分钟`
      });
    }

    return sources;
  }

  /**
   * 获取挂号压力值
   */
  private getRegistrationPressure(workload: DepartmentWorkload): number {
    if (DEFAULT_BASELINE.registrationBaseline === 0) return 0;
    return workload.registrationCount / DEFAULT_BASELINE.registrationBaseline;
  }

  /**
   * 获取候诊压力值
   */
  private getWaitingPressure(workload: DepartmentWorkload): number {
    if (DEFAULT_BASELINE.waitingBaseline === 0) return 0;
    return workload.waitingCount / DEFAULT_BASELINE.waitingBaseline;
  }

  /**
   * 获取床位压力值
   */
  private getBedPressure(workload: DepartmentWorkload): number {
    if (workload.bedTotal === 0 || DEFAULT_BASELINE.bedBaseline === 0) return 0;
    const actualOccupancyRate = workload.bedOccupancy / workload.bedTotal;
    return actualOccupancyRate / DEFAULT_BASELINE.bedBaseline;
  }

  /**
   * 获取手术压力值
   */
  private getOperationPressure(workload: DepartmentWorkload): number {
    if (DEFAULT_BASELINE.operationBaseline === 0) return 0;
    return workload.operationCount / DEFAULT_BASELINE.operationBaseline;
  }

  /**
   * 获取等待时间压力值
   */
  private getWaitTimePressure(workload: DepartmentWorkload): number {
    const baseline = DEFAULT_BASELINE.waitTimeBaseline;
    if (baseline === 0) return 0;
    if (workload.avgWaitTime <= baseline) return 1;
    return Math.pow(workload.avgWaitTime / baseline, 1.5);
  }

  /**
   * 计算严重程度（实际值/基准值的偏离程度）
   */
  private calculateSeverity(actual: number, baseline: number): number {
    if (baseline === 0) return 0;
    // 严重程度 = 实际值 / 基准值 - 1，表示超出基准的程度
    // 例如：actual=150, baseline=100 -> severity=0.5（超出50%）
    return actual / baseline - 1;
  }

  /**
   * 计算床位严重程度
   */
  private calculateBedSeverity(bedOccupancy: number, bedTotal: number): number {
    if (bedTotal === 0) return 0;
    const actualRate = bedOccupancy / bedTotal;
    return actualRate / DEFAULT_BASELINE.bedBaseline - 1;
  }
}
