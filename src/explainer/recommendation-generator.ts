/**
 * 建议生成器
 * 基于压力来源和严重程度生成管理建议
 */

import { PressureSource, PressureSourceType } from '../types.js';

/**
 * 严重程度阈值
 * severity >= 1.0 -> critical（实际值是基准的2倍以上）
 * severity >= 0.5 -> high（实际值是基准的1.5倍以上）
 */
const CRITICAL_SEVERITY_THRESHOLD = 1.0;
const HIGH_SEVERITY_THRESHOLD = 0.5;

/**
 * 压力来源类型 -> 基础建议
 */
const SOURCE_RECOMMENDATIONS: Record<PressureSourceType, string> = {
  patient_surge: '建议增加出诊医生或限号分流',
  bed_shortage: '建议加快出院办理或协调转科',
  staff_shortage: '建议调整排班或临时调配人员',
};

/**
 * 严重程度 -> 紧迫性前缀
 */
function getUrgencyPrefix(severity: number): string {
  if (severity >= CRITICAL_SEVERITY_THRESHOLD) {
    return '【立即处理】';
  }
  if (severity >= HIGH_SEVERITY_THRESHOLD) {
    return '【24h内处理】';
  }
  return '';
}

/**
 * 建议生成器类
 */
export class RecommendationGenerator {
  /**
   * 基于压力来源生成建议列表
   * @param sources 压力来源列表
   * @returns 建议列表
   */
  generateRecommendations(sources: PressureSource[]): string[] {
    if (!sources || sources.length === 0) {
      return ['当前各维度压力正常，维持日常运营即可'];
    }

    const recommendations: string[] = [];

    for (const source of sources) {
      const baseRecommendation = SOURCE_RECOMMENDATIONS[source.type];
      const urgencyPrefix = getUrgencyPrefix(source.severity);

      if (urgencyPrefix) {
        recommendations.push(`${urgencyPrefix}${baseRecommendation}。${source.description}`);
      } else {
        recommendations.push(`${baseRecommendation}。${source.description}`);
      }
    }

    return recommendations;
  }
}
