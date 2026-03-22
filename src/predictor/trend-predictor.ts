/**
 * 3-7 天趋势预测模块
 * 基于历史数据的简单线性回归预测
 */

import { PressureTrend, DepartmentWorkload } from '../types.js';
import { HistoryStore, historyStore } from '../data/store.js';

// 最小历史数据天数要求
const MIN_HISTORY_DAYS = 7;
const REGRESSION_HISTORY_DAYS = 14; // 回归分析使用最近 14 天数据

/**
 * 线性回归结果
 */
interface LinearRegressionResult {
  slope: number;      // 斜率
  intercept: number;   // 截距
  residuals: number[]; // 残差数组
  stdError: number;    // 残差标准差
  rSquared: number;   // R² 决定系数
}

/**
 * 简单线性回归计算
 * @param x x 值数组（天数索引）
 * @param y y 值数组（压力指数）
 * @returns 线性回归结果
 */
function linearRegression(x: number[], y: number[]): LinearRegressionResult {
  const n = x.length;

  // 计算均值
  const meanX = x.reduce((a, b) => a + b, 0) / n;
  const meanY = y.reduce((a, b) => a + b, 0) / n;

  // 计算斜率和截距
  let numerator = 0;
  let denominator = 0;
  for (let i = 0; i < n; i++) {
    numerator += (x[i] - meanX) * (y[i] - meanY);
    denominator += (x[i] - meanX) * (x[i] - meanX);
  }

  const slope = denominator !== 0 ? numerator / denominator : 0;
  const intercept = meanY - slope * meanX;

  // 计算残差和标准误差
  const residuals: number[] = [];
  let ssRes = 0; // 残差平方和
  let ssTot = 0; // 总平方和

  for (let i = 0; i < n; i++) {
    const predicted = slope * x[i] + intercept;
    const residual = y[i] - predicted;
    residuals.push(residual);
    ssRes += residual * residual;
    ssTot += (y[i] - meanY) * (y[i] - meanY);
  }

  // 残差标准误差（自由度修正）
  const stdError = n > 2 ? Math.sqrt(ssRes / (n - 2)) : 0;

  // R² 决定系数
  const rSquared = ssTot !== 0 ? 1 - ssRes / ssTot : 0;

  return { slope, intercept, residuals, stdError, rSquared };
}

/**
 * 趋势预测器类
 */
export class TrendPredictor {
  private store: HistoryStore;

  constructor(store?: HistoryStore) {
    this.store = store ?? historyStore;
  }

  /**
   * 预测指定科室未来 N 天的压力趋势
   * @param departmentId 科室 ID
   * @param days 预测天数（3-7）
   * @returns 压力趋势数据，若历史数据不足 7 天返回 null
   */
  async predict(departmentId: string, days: number): Promise<PressureTrend | null> {
    // 限制预测天数范围
    const predictDays = Math.max(3, Math.min(7, days));

    // 获取最近 14 天历史数据（用于回归分析）
    const historyData = await this.store.getHistory(departmentId, REGRESSION_HISTORY_DAYS);

    // 按时间排序（从旧到新）
    historyData.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

    // 检查历史数据是否充足
    if (historyData.length < MIN_HISTORY_DAYS) {
      return null;
    }

    // 提取历史压力指数
    const pressureIndices = historyData.map(w => w.pressureIndex);
    const timestamps = historyData.map(w => w.timestamp);

    // 创建 x 值数组（天数索引，从 0 开始）
    const x = Array.from({ length: historyData.length }, (_, i) => i);

    // 执行线性回归
    const regression = linearRegression(x, pressureIndices);

    // 计算置信区间（使用 1.96 倍标准误差对应 95% 置信度）
    // 预测越远，置信区间越大
    const confidenceMultiplier = 1.96;

    // 生成预测
    const lastIndex = historyData.length - 1;
    const predictions: number[] = [];
    const confidence: number[] = [];

    for (let i = 1; i <= predictDays; i++) {
      const futureIndex = lastIndex + i;
      const predicted = regression.slope * futureIndex + regression.intercept;

      // 置信区间随预测天数增加而扩大
      const expandedStdError = regression.stdError * Math.sqrt(1 + i / historyData.length);
      const conf = confidenceMultiplier * expandedStdError;

      predictions.push(Math.max(0, predicted)); // 压力指数不能为负
      confidence.push(Math.max(0, conf));
    }

    // 生成未来时间戳
    const lastTimestamp = historyData[historyData.length - 1].timestamp;
    const futureTimestamps: Date[] = [];
    for (let i = 1; i <= predictDays; i++) {
      const futureDate = new Date(lastTimestamp);
      futureDate.setDate(futureDate.getDate() + i);
      futureTimestamps.push(futureDate);
    }

    return {
      departmentId,
      timestamps: [...timestamps, ...futureTimestamps],
      pressureIndices: [...pressureIndices, ...predictions],
      predictions,
      confidence,
    };
  }

  /**
   * 获取预测说明信息
   * @param trend 趋势数据
   * @returns 说明字符串
   */
  getPredictionInfo(trend: PressureTrend): string {
    if (!trend || trend.predictions.length === 0) {
      return '无足够历史数据用于预测';
    }

    const lastActual = trend.pressureIndices[trend.pressureIndices.length - trend.predictions.length - 1];
    const lastPredicted = trend.predictions[trend.predictions.length - 1];
    const change = lastPredicted - lastActual;

    let direction: string;
    if (Math.abs(change) < 0.05) {
      direction = '基本持平';
    } else if (change > 0) {
      direction = '上升';
    } else {
      direction = '下降';
    }

    return `基于 ${trend.timestamps.length - trend.predictions.length} 天历史数据的线性回归预测，未来 ${trend.predictions.length} 天趋势${direction}，变化幅度约 ${Math.abs(change).toFixed(2)}`;
  }
}

// 单例导出
export const trendPredictor = new TrendPredictor();