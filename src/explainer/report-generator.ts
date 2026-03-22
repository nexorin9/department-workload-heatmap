/**
 * 分析报告生成器
 * 整合归因和建议，输出完整分析报告
 */

import { DepartmentWorkload, AnalysisResult, PressureSource } from '../types.js';
import { PressureExplainer } from './pressure-explainer.js';
import { RecommendationGenerator } from './recommendation-generator.js';
import { calculatePressureIndex, getPressureLevel, getPressureLevelText } from '../analyzer/pressure-calculator.js';

/**
 * 分析报告生成器类
 */
export class ReportGenerator {
  private explainer: PressureExplainer;
  private recommender: RecommendationGenerator;

  constructor() {
    this.explainer = new PressureExplainer();
    this.recommender = new RecommendationGenerator();
  }

  /**
   * 生成完整分析报告
   * @param workload 科室工作量数据
   * @returns 分析结果
   */
  generateReport(workload: DepartmentWorkload): AnalysisResult {
    const pressureIndex = calculatePressureIndex(workload);
    const pressureSources = this.explainer.explain(workload);
    const recommendations = this.recommender.generateRecommendations(pressureSources);

    return {
      departmentId: workload.departmentId,
      pressureIndex,
      pressureSources,
      recommendations,
      generatedAt: new Date(),
    };
  }

  /**
   * 格式化报告为 JSON 字符串
   * @param report 分析结果
   * @param pretty 是否美化输出
   * @returns JSON 字符串
   */
  toJSON(report: AnalysisResult, pretty: boolean = false): string {
    const output = {
      departmentId: report.departmentId,
      pressureIndex: Math.round(report.pressureIndex * 100) / 100,
      pressureLevel: getPressureLevelText(getPressureLevel(report.pressureIndex)),
      pressureSources: report.pressureSources.map(source => ({
        type: source.type,
        severity: Math.round(source.severity * 100) / 100,
        description: source.description,
      })),
      recommendations: report.recommendations,
      generatedAt: report.generatedAt.toISOString(),
    };

    return pretty ? JSON.stringify(output, null, 2) : JSON.stringify(output);
  }

  /**
   * 格式化报告为 CSV 字符串
   * @param report 分析结果
   * @returns CSV 字符串
   */
  toCSV(report: AnalysisResult): string {
    const header = 'departmentId,pressureIndex,pressureLevel,sourceType,sourceSeverity,sourceDescription,recommendation,generatedAt';
    const pressureLevel = getPressureLevelText(getPressureLevel(report.pressureIndex));

    // 如果没有压力来源或建议，填入空值
    if (report.pressureSources.length === 0 && report.recommendations.length === 0) {
      const row = [
        report.departmentId,
        Math.round(report.pressureIndex * 100) / 100,
        pressureLevel,
        '', '', '', '', report.generatedAt.toISOString()
      ];
      return [header, row.join(',')].join('\n');
    }

    // 多行输出：每个压力源和建议组合成一行
    const maxRows = Math.max(report.pressureSources.length, report.recommendations.length);
    const rows: string[] = [];

    for (let i = 0; i < maxRows; i++) {
      const source = report.pressureSources[i];
      const recommendation = report.recommendations[i];

      const row = [
        i === 0 ? report.departmentId : '',
        i === 0 ? (Math.round(report.pressureIndex * 100) / 100).toString() : '',
        i === 0 ? pressureLevel : '',
        source ? source.type : '',
        source ? (Math.round(source.severity * 100) / 100).toString() : '',
        source ? `"${source.description.replace(/"/g, '""')}"` : '',
        recommendation ? `"${recommendation.replace(/"/g, '""')}"` : '',
        i === 0 ? report.generatedAt.toISOString() : '',
      ];
      rows.push(row.join(','));
    }

    return [header, ...rows].join('\n');
  }

  /**
   * 打印报告到控制台（友好格式）
   * @param report 分析结果
   */
  printReport(report: AnalysisResult): void {
    const pressureLevel = getPressureLevelText(getPressureLevel(report.pressureIndex));
    const levelIcon = pressureLevel === '危急' ? '🔴' :
                      pressureLevel === '高度' ? '🟠' :
                      pressureLevel === '轻度' ? '🟡' : '🟢';

    console.log('\n========================================');
    console.log(`📊 科室分析报告：${report.departmentId}`);
    console.log('========================================');
    console.log(`压力指数：${Math.round(report.pressureIndex * 100) / 100} (${levelIcon} ${pressureLevel})`);

    if (report.pressureSources.length > 0) {
      console.log('\n🔍 压力来源：');
      for (const source of report.pressureSources) {
        console.log(`   • [${source.type}] ${source.description} (严重程度: ${Math.round(source.severity * 100)}%)`);
      }
    } else {
      console.log('\n🔍 压力来源：无异常');
    }

    if (report.recommendations.length > 0) {
      console.log('\n💡 建议措施：');
      for (const rec of report.recommendations) {
        console.log(`   • ${rec}`);
      }
    }

    console.log(`\n生成时间：${report.generatedAt.toLocaleString('zh-CN')}`);
    console.log('========================================\n');
  }
}
