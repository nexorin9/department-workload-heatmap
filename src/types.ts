/**
 * 科室工作量晴雨表 - 核心数据类型定义
 */

/**
 * 科室工作量数据
 */
export interface DepartmentWorkload {
  departmentId: string;
  departmentName: string;
  registrationCount: number;    // 挂号量
  waitingCount: number;         // 候诊量
  admissionCount: number;      // 入院量
  dischargeCount: number;       // 出院量
  bedOccupancy: number;         // 床位占用数
  bedTotal: number;             // 床位总数
  operationCount: number;        // 当日手术量
  avgWaitTime: number;          // 平均等待时间（分钟）
  pressureIndex: number;        // 压力指数
  timestamp: Date;              // 数据时间戳
}

/**
 * 压力趋势数据（用于预测）
 */
export interface PressureTrend {
  departmentId: string;
  timestamps: Date[];          // 历史时间点
  pressureIndices: number[];    // 历史压力指数
  predictions: number[];       // 预测压力指数
  confidence: number[];        // 置信区间
}

/**
 * 压力来源类型
 */
export type PressureSourceType = 'patient_surge' | 'bed_shortage' | 'staff_shortage';

/**
 * 压力来源
 */
export interface PressureSource {
  type: PressureSourceType;
  severity: number;             // 严重程度（实际值/基准值的偏离程度）
  description: string;          // 描述
}

/**
 * 分析结果
 */
export interface AnalysisResult {
  departmentId: string;
  pressureIndex: number;
  pressureSources: PressureSource[];
  recommendations: string[];
  generatedAt: Date;
}

/**
 * 告警信息
 */
export interface Alert {
  departmentId: string;
  departmentName: string;
  level: 'high' | 'critical';
  message: string;
  timestamp: Date;
}

/**
 * 压力等级
 */
export type PressureLevel = 'low' | 'medium' | 'high' | 'critical';
