/**
 * 工作量分析器 - 整合数据采集、压力计算和历史存储
 */

import { DepartmentWorkload } from '../types.js';
import { HisCollector, getHisCollector } from '../data/his-collector.js';
import { PressureCalculator } from './pressure-calculator.js';
import { historyStore } from '../data/store.js';
import { DEPARTMENT_IDS, DEPARTMENT_INFO } from '../data/sample-data.js';

/**
 * 科室基础信息
 */
interface DepartmentInfo {
  departmentId: string;
  departmentName: string;
  bedTotal: number;
}

/**
 * 工作量分析器类
 * 整合 HisCollector、PressureCalculator 和 HistoryStore
 */
export class WorkloadAnalyzer {
  private collector: HisCollector;
  private calculator: PressureCalculator;

  constructor() {
    this.collector = getHisCollector();
    this.calculator = new PressureCalculator();
  }

  /**
   * 获取科室基础信息
   */
  private getDepartmentInfo(departmentId: string): DepartmentInfo | undefined {
    return DEPARTMENT_INFO.find(d => d.departmentId === departmentId);
  }

  /**
   * 分析单个科室的工作量数据
   * @param departmentId 科室ID
   * @returns 科室工作量数据（含压力指数）
   */
  async analyzeDepartment(departmentId: string): Promise<DepartmentWorkload> {
    // 并行获取三类数据
    const [registrationData, bedData, admissionData] = await Promise.all([
      this.collector.fetchRegistrationData(departmentId),
      this.collector.fetchBedData(departmentId),
      this.collector.fetchAdmissionData(departmentId),
    ]);

    // 获取科室基础信息
    const deptInfo = this.getDepartmentInfo(departmentId);

    // 构建工作量数据
    const workload: DepartmentWorkload = {
      departmentId,
      departmentName: deptInfo?.departmentName || departmentId,
      registrationCount: registrationData.count,
      waitingCount: registrationData.avgWaitTime,
      admissionCount: admissionData.admissionCount,
      dischargeCount: admissionData.dischargeCount,
      bedOccupancy: bedData.occupied,
      bedTotal: bedData.total,
      operationCount: admissionData.operationCount,
      avgWaitTime: registrationData.avgWaitTime,
      pressureIndex: 0, // 待计算
      timestamp: new Date(),
    };

    // 计算压力指数
    workload.pressureIndex = this.calculator.calculate(workload);

    return workload;
  }

  /**
   * 分析所有科室的工作量数据
   * @returns 所有科室的工作量数据数组
   */
  async analyzeAllDepartments(): Promise<DepartmentWorkload[]> {
    const workloads: DepartmentWorkload[] = [];

    for (const departmentId of DEPARTMENT_IDS) {
      const workload = await this.analyzeDepartment(departmentId);
      workloads.push(workload);
    }

    return workloads;
  }

  /**
   * 刷新数据并重新分析（清除缓存后分析所有科室）
   * @returns 所有科室的刷新后工作量数据
   */
  async refreshAndAnalyze(): Promise<DepartmentWorkload[]> {
    // 清除采集器缓存，确保获取最新数据
    this.collector.clearCache();

    // 分析所有科室
    const workloads = await this.analyzeAllDepartments();

    // 保存到历史记录
    await historyStore.saveWorkload(workloads);

    return workloads;
  }

  /**
   * 获取指定科室的历史数据
   * @param departmentId 科室ID
   * @param days 历史天数（默认14天）
   * @returns 历史工作量数据数组
   */
  async getDepartmentHistory(departmentId: string, days: number = 14): Promise<DepartmentWorkload[]> {
    return historyStore.getHistory(departmentId, days);
  }

  /**
   * 清理过期历史数据
   * @param retentionDays 保留天数（默认从配置读取）
   * @returns 删除的文件数量
   */
  async cleanupHistory(retentionDays?: number): Promise<number> {
    return historyStore.cleanup(retentionDays);
  }

  /**
   * 获取历史数据统计
   */
  async getHistoryStats(): Promise<{ fileCount: number; totalRecords: number; dateRange: { start: string | null; end: string | null } }> {
    return historyStore.getStats();
  }
}

// 导出单例
let analyzerInstance: WorkloadAnalyzer | null = null;

export function getWorkloadAnalyzer(): WorkloadAnalyzer {
  if (!analyzerInstance) {
    analyzerInstance = new WorkloadAnalyzer();
  }
  return analyzerInstance;
}
