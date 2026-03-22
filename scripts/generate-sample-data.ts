/**
 * 示例数据生成脚本
 * 生成 30 天历史数据，输出到 data/history/ 目录
 */

import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { DepartmentWorkload } from '../src/types.js';
import { generateSampleData, DEPARTMENT_INFO } from '../src/data/sample-data.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 查找项目根目录
function findProjectRoot(): string {
  let dir = __dirname;
  while (dir !== path.dirname(dir)) {
    if (fs.existsSync(path.join(dir, 'package.json'))) {
      return dir;
    }
    dir = path.dirname(dir);
  }
  return __dirname;
}

// 获取历史数据目录
function getHistoryDir(): string {
  const projectRoot = findProjectRoot();
  return path.join(projectRoot, 'data', 'history');
}

// 确保目录存在
function ensureDir(dirPath: string): void {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

// 获取日期字符串
function getDateString(date: Date): string {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d.toISOString().split('T')[0];
}

// 主函数
async function main() {
  const DAYS = 30;
  const historyDir = getHistoryDir();

  console.log(`正在生成 ${DAYS} 天的示例历史数据...`);
  console.log(`输出目录: ${historyDir}`);

  // 生成数据
  const allData = generateSampleData(DAYS);
  console.log(`共生成 ${allData.length} 条记录（含 ${DEPARTMENT_INFO.length} 个科室 x ${DAYS} 天）`);

  // 确保目录存在
  ensureDir(historyDir);

  // 按日期分组并保存
  const byDate = new Map<string, DepartmentWorkload[]>();

  for (const workload of allData) {
    const dateStr = getDateString(workload.timestamp);
    if (!byDate.has(dateStr)) {
      byDate.set(dateStr, []);
    }
    byDate.get(dateStr)!.push(workload);
  }

  let savedFiles = 0;
  for (const [dateStr, workloads] of byDate) {
    const filePath = path.join(historyDir, `${dateStr}.json`);
    fs.writeFileSync(filePath, JSON.stringify(workloads, null, 2), 'utf-8');
    savedFiles++;
  }

  console.log(`\n完成！已保存 ${savedFiles} 个数据文件到 data/history/ 目录`);
  console.log(`\n各科室数据概要（最近一天）:`);

  const latestDate = Array.from(byDate.keys()).sort().pop()!;
  const latestData = byDate.get(latestDate) || [];

  for (const dept of DEPARTMENT_INFO) {
    const deptData = latestData.find(w => w.departmentId === dept.departmentId);
    if (deptData) {
      console.log(`  - ${dept.departmentName} (${dept.departmentId}): 压力指数=${deptData.pressureIndex}`);
    }
  }
}

main().catch(err => {
  console.error('生成示例数据失败:', err);
  process.exit(1);
});