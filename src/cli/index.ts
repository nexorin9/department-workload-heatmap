/**
 * CLI 命令行入口
 * 科室工作量晴雨表 - 支持 analyze、predict、report、web 命令
 */

import { Command } from 'commander';
import { getWorkloadAnalyzer } from '../analyzer/workload-analyzer.js';
import { trendPredictor } from '../predictor/trend-predictor.js';
import { ReportGenerator } from '../explainer/report-generator.js';
import { DEPARTMENT_IDS, DEPARTMENT_INFO } from '../data/sample-data.js';
import { getPressureLevel, getPressureLevelText, getPressureColor } from '../analyzer/pressure-calculator.js';
import { DepartmentWorkload } from '../types.js';
import { Alerter } from '../alerts/alerter.js';

const program = new Command();

// 压力等级图标
const LEVEL_ICONS: Record<string, string> = {
  low: '🟢',
  medium: '🟡',
  high: '🟠',
  critical: '🔴',
};

/**
 * 格式化工作量为表格输出
 */
function formatWorkloadTable(workloads: DepartmentWorkload[]): void {
  console.log('\n┌─────────────────────────────────────────────────────────────────────────────┐');
  console.log('│                          科室工作量一览表                                    │');
  console.log('├───────────────┬──────────┬──────────┬──────────┬──────────┬──────────┬──────────┤');
  console.log('│ 科室          │ 压力指数 │ 压力等级 │ 床位占用 │ 候诊量   │ 等待时间 │ 状态     │');
  console.log('├───────────────┼──────────┼──────────┼──────────┼──────────┼──────────┼──────────┤');

  for (const w of workloads) {
    const level = getPressureLevel(w.pressureIndex);
    const icon = LEVEL_ICONS[level] || '⚪';
    const bedRate = w.bedTotal > 0 ? `${Math.round((w.bedOccupancy / w.bedTotal) * 100)}%` : 'N/A';

    const deptName = w.departmentName.substring(0, 6);
    console.log(
      `│ ${deptName.padEnd(11)} │ ${w.pressureIndex.toFixed(2).padStart(6)} │ ${getPressureLevelText(level).padStart(6)} │ ${bedRate.padStart(6)} │ ${String(w.waitingCount).padStart(6)} │ ${String(w.avgWaitTime + 'min').padStart(6)} │ ${icon}     │`
    );
  }

  console.log('└───────────────┴──────────┴──────────┴──────────┴──────────┴──────────┴──────────┘');
}

/**
 * 格式化输出数据
 */
function formatOutput(data: unknown, format: string): string {
  if (format === 'json') {
    return JSON.stringify(data, null, 2);
  }
  // 对于表格形式，返回原始数据供调用方处理
  return JSON.stringify(data);
}

// ============ analyze 命令 ============
program
  .command('analyze')
  .description('分析科室工作量（默认全院）')
  .argument('[departmentId]', '科室ID（不指定则分析全院）')
  .option('-a, --all', '分析所有科室')
  .option('-o, --output <file>', '输出到文件')
  .option('-f, --format <format>', '输出格式 (json|csv|table)', 'table')
  .action(async (departmentId?: string, options?: { all?: boolean; output?: string; format?: string }) => {
    const analyzer = getWorkloadAnalyzer();
    const alerter = new Alerter();
    const opts = options || {};

    try {
      let workloads: DepartmentWorkload[];

      if (opts.all || !departmentId) {
        // 分析所有科室
        workloads = await analyzer.refreshAndAnalyze();
        console.log(`\n📊 全院工作量分析完成，共 ${workloads.length} 个科室\n`);
      } else {
        // 分析指定科室
        const validDept = DEPARTMENT_IDS.includes(departmentId);
        if (!validDept) {
          console.error(`❌ 未知科室ID: ${departmentId}`);
          console.log(`可用科室: ${DEPARTMENT_IDS.join(', ')}`);
          process.exit(1);
        }
        workloads = [await analyzer.analyzeDepartment(departmentId)];
        console.log(`\n📊 科室 ${departmentId} 分析完成\n`);
      }

      // 集成告警检查
      const alerts = alerter.check(workloads);
      if (alerts.length > 0) {
        console.log(`\n🚨 共触发 ${alerts.length} 条告警\n`);
      }

      // 根据格式输出
      if (opts.format === 'json') {
        const output = workloads.map(w => ({
          departmentId: w.departmentId,
          departmentName: w.departmentName,
          pressureIndex: Math.round(w.pressureIndex * 100) / 100,
          pressureLevel: getPressureLevelText(getPressureLevel(w.pressureIndex)),
          registrationCount: w.registrationCount,
          waitingCount: w.waitingCount,
          bedOccupancy: w.bedOccupancy,
          bedTotal: w.bedTotal,
          avgWaitTime: w.avgWaitTime,
          timestamp: w.timestamp.toISOString(),
        }));
        console.log(JSON.stringify(output, null, 2));
      } else if (opts.format === 'csv') {
        // CSV 表头
        console.log('departmentId,departmentName,pressureIndex,pressureLevel,registrationCount,waitingCount,bedOccupancy,bedTotal,avgWaitTime,timestamp');
        for (const w of workloads) {
          console.log(`${w.departmentId},${w.departmentName},${w.pressureIndex.toFixed(2)},${getPressureLevelText(getPressureLevel(w.pressureIndex))},${w.registrationCount},${w.waitingCount},${w.bedOccupancy},${w.bedTotal},${w.avgWaitTime},${w.timestamp.toISOString()}`);
        }
      } else {
        // 表格输出
        formatWorkloadTable(workloads);

        // 输出汇总信息
        const avgPressure = workloads.reduce((sum, w) => sum + w.pressureIndex, 0) / workloads.length;
        const maxPressure = Math.max(...workloads.map(w => w.pressureIndex));
        const highCount = workloads.filter(w => getPressureLevel(w.pressureIndex) === 'high' || getPressureLevel(w.pressureIndex) === 'critical').length;

        console.log(`\n📈 全院平均压力指数: ${avgPressure.toFixed(2)}`);
        console.log(`📈 最高压力指数: ${maxPressure.toFixed(2)}`);
        console.log(`⚠️  高压力科室数: ${highCount}`);
      }

      // 输出到文件
      if (opts.output) {
        const fs = await import('fs');
        const data = opts.format === 'json' || opts.format === 'csv'
          ? (opts.format === 'json' ? JSON.stringify(workloads, null, 2) : workloads.map(w => `${w.departmentId},${w.departmentName},${w.pressureIndex.toFixed(2)}`).join('\n'))
          : JSON.stringify(workloads, null, 2);
        fs.writeFileSync(opts.output, data, 'utf-8');
        console.log(`\n💾 已保存到: ${opts.output}`);
      }
    } catch (error) {
      console.error('❌ 分析失败:', error);
      process.exit(1);
    }
  });

// ============ predict 命令 ============
program
  .command('predict')
  .description('预测科室压力趋势（需历史数据）')
  .argument('[departmentId]', '科室ID')
  .option('-d, --days <number>', '预测天数 (3-7)', '7')
  .option('-o, --output <file>', '输出到文件')
  .option('-f, --format <format>', '输出格式 (json|table)', 'table')
  .action(async (departmentId?: string, options?: { days?: string; output?: string; format?: string }) => {
    const opts = options || {};
    const days = parseInt(opts.days || '7', 10);

    if (!departmentId) {
      console.error('❌ 请指定科室ID');
      console.log('用法: department-workload predict <departmentId> [options]');
      process.exit(1);
    }

    const validDept = DEPARTMENT_IDS.includes(departmentId);
    if (!validDept) {
      console.error(`❌ 未知科室ID: ${departmentId}`);
      console.log(`可用科室: ${DEPARTMENT_IDS.join(', ')}`);
      process.exit(1);
    }

    try {
      console.log(`\n🔮 正在预测 ${departmentId} 未来 ${days} 天趋势...\n`);

      const trend = await trendPredictor.predict(departmentId, days);

      if (!trend) {
        console.log('⚠️  历史数据不足（需要至少7天历史数据），无法进行预测');
        console.log('💡 提示: 请先运行 "department-workload analyze --all" 收集数据');
        process.exit(0);
      }

      if (opts.format === 'json') {
        const output = {
          departmentId: trend.departmentId,
          predictions: trend.predictions.map((p, i) => ({
            date: trend.timestamps[trend.timestamps.length - trend.predictions.length + i].toISOString().split('T')[0],
            predictedPressure: Math.round(p * 100) / 100,
            confidence: Math.round(trend.confidence[i] * 100) / 100,
          })),
        };
        console.log(JSON.stringify(output, null, 2));
      } else {
        // 表格输出预测结果
        console.log('┌────────────────┬──────────┬──────────┐');
        console.log('│ 日期           │ 预测指数  │ 置信区间  │');
        console.log('├────────────────┼──────────┼──────────┤');

        for (let i = 0; i < trend.predictions.length; i++) {
          const date = trend.timestamps[trend.timestamps.length - trend.predictions.length + i]
            .toISOString().split('T')[0];
          const pred = trend.predictions[i];
          const conf = trend.confidence[i];
          console.log(`│ ${date}      │ ${pred.toFixed(2).padStart(6)} │ ±${conf.toFixed(2).padStart(4)} │`);
        }
        console.log('└────────────────┴──────────┴──────────┘');

        // 输出预测说明
        const info = trendPredictor.getPredictionInfo(trend);
        console.log(`\n📝 ${info}`);
      }

      // 输出到文件
      if (opts.output) {
        const fs = await import('fs');
        fs.writeFileSync(opts.output, JSON.stringify(trend, null, 2), 'utf-8');
        console.log(`\n💾 已保存到: ${opts.output}`);
      }
    } catch (error) {
      console.error('❌ 预测失败:', error);
      process.exit(1);
    }
  });

// ============ report 命令 ============
program
  .command('report')
  .description('生成科室完整分析报告')
  .argument('[departmentId]', '科室ID')
  .option('-o, --output <file>', '输出到文件')
  .option('-f, --format <format>', '输出格式 (json|csv|text)', 'text')
  .action(async (departmentId?: string, options?: { output?: string; format?: string }) => {
    const opts = options || {};

    if (!departmentId) {
      console.error('❌ 请指定科室ID');
      console.log('用法: department-workload report <departmentId> [options]');
      process.exit(1);
    }

    const validDept = DEPARTMENT_IDS.includes(departmentId);
    if (!validDept) {
      console.error(`❌ 未知科室ID: ${departmentId}`);
      console.log(`可用科室: ${DEPARTMENT_IDS.join(', ')}`);
      process.exit(1);
    }

    try {
      const analyzer = getWorkloadAnalyzer();
      const reportGen = new ReportGenerator();

      console.log(`\n📋 正在生成 ${departmentId} 分析报告...\n`);

      // 获取最新数据
      const workload = await analyzer.analyzeDepartment(departmentId);

      // 生成报告
      const report = reportGen.generateReport(workload);

      // 根据格式输出
      if (opts.format === 'json') {
        console.log(reportGen.toJSON(report, true));
      } else if (opts.format === 'csv') {
        console.log(reportGen.toCSV(report));
      } else {
        reportGen.printReport(report);
      }

      // 输出到文件
      if (opts.output) {
        const fs = await import('fs');
        let content: string;
        if (opts.format === 'json') {
          content = reportGen.toJSON(report, true);
        } else if (opts.format === 'csv') {
          content = reportGen.toCSV(report);
        } else {
          // text 格式需要自己构造
          content = reportGen.toJSON(report, true);
        }
        fs.writeFileSync(opts.output, content, 'utf-8');
        console.log(`\n💾 已保存到: ${opts.output}`);
      }
    } catch (error) {
      console.error('❌ 报告生成失败:', error);
      process.exit(1);
    }
  });

// ============ web 命令 ============
program
  .command('web')
  .description('启动 Web 服务')
  .option('-p, --port <number>', '端口号', '3000')
  .action(async (options?: { port?: string }) => {
    const port = parseInt(options?.port || '3000', 10);

    console.log('\n🌐 正在启动 Web 服务...\n');

    // 设置端口环境变量
    process.env.PORT = String(port);

    const { spawn } = await import('child_process');

    // 优先尝试运行编译后的 dist 版本
    const fs = await import('fs');
    const distPath = new URL('./dist/web/server.js', import.meta.url);

    if (fs.existsSync(distPath)) {
      // 运行编译后的版本
      const child = spawn('node', [distPath.pathname], {
        stdio: 'inherit',
        env: { ...process.env },
      });

      child.on('error', (err) => {
        console.error('❌ Web 服务启动失败:', err);
        process.exit(1);
      });
    } else {
      // 使用 ts-node 运行源码
      console.log('⚠️  检测到模块未编译，正在使用 ts-node 启动...\n');
      const child = spawn('npx', ['ts-node', '--esm', 'src/web/server.ts'], {
        stdio: 'inherit',
        env: { ...process.env },
      });

      child.on('error', (err) => {
        console.error('❌ Web 服务启动失败:', err);
        process.exit(1);
      });
    }

    // 保持进程运行
    process.on('SIGINT', () => {
      console.log('\n\n👋 Web 服务已停止');
      process.exit(0);
    });
  });

// ============ 全局选项 ============
program
  .name('department-workload')
  .description('科室工作量晴雨表 - 整合HIS数据，AI推断科室工作压力')
  .version('1.0.0');

// 解析命令行参数
program.parse();