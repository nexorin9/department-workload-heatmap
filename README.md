# 科室工作量晴雨表

整合 HIS 实时数据（挂号、入出院、床位使用），AI 推断各科室真实工作压力，生成可视化热力图和日报，辅助科主任和管理者快速决策。

## 功能特性

- **实时数据采集**：从 HIS 系统获取挂号、入出院、床位使用等实时数据
- **压力指数计算**：基于多维度指标计算科室工作压力指数（0-100）
- **热力图可视化**：科室网格热力图，颜色从绿到红直观显示压力等级
- **3-7 天趋势预测**：基于历史数据的线性回归预测
- **压力来源归因**：智能诊断压力来源（患者激增、床位紧张、人员短缺）
- **建议生成**：根据压力来源自动生成处理建议
- **CLI 批量分析**：支持命令行批量分析所有科室
- **Web 端详情查看**：交互式 Web 界面查看科室详情
- **告警机制**：压力超阈值时自动告警

## 技术栈

- **语言**：TypeScript
- **运行时**：Node.js 20+
- **Web 框架**：Express + EJS
- **图表**：Chart.js
- **CLI**：Commander.js
- **构建**：tsc

## 目录结构

```
department-workload-heatmap/
├── src/
│   ├── cli/              # CLI 命令行入口
│   ├── web/              # Web 服务端
│   │   ├── public/       # 静态资源
│   │   │   ├── css/       # 样式文件
│   │   │   └── js/        # 前端脚本
│   │   └── views/         # EJS 模板
│   ├── analyzer/          # 压力计算引擎
│   ├── predictor/         # 趋势预测
│   ├── explainer/         # 归因分析与建议
│   ├── data/              # 数据采集与存储
│   ├── alerts/            # 告警机制
│   ├── config.ts          # 配置管理
│   └── types.ts           # 类型定义
├── data/                  # 数据存储目录
│   └── history/           # 历史数据
├── package.json
├── tsconfig.json
└── README.md
```

## 安装步骤

### 环境要求

- Node.js 20+
- npm

### 安装依赖

```bash
npm install
```

### 配置

复制 `.env.example` 为 `.env`，根据需要修改配置：

```bash
cp .env.example .env
```

### 构建

```bash
npm run build
```

## 使用示例

### CLI 批量分析

```bash
# 分析所有科室
npm run cli -- analyze --all

# 分析指定科室
npm run cli -- analyze emergency

# 生成分析报告
npm run cli -- report emergency

# 预测趋势
npm run cli -- predict emergency --days 7
```

### 启动 Web 服务

```bash
npm run web
```

访问 http://localhost:3000/web 查看热力图。

### API 接口

- `GET /api/workload` - 获取所有科室当前压力数据
- `GET /api/workload/:id` - 获取指定科室详情
- `GET /api/trend/:id` - 获取指定科室预测趋势
- `GET /api/report/:id` - 获取完整分析报告

## 压力等级说明

| 等级 | 颜色 | 压力指数 | 说明 |
|------|------|----------|------|
| 低 (low) | 绿色 | 0-25 | 科室运行正常 |
| 中 (medium) | 黄色 | 26-50 | 需关注 |
| 高 (high) | 橙色 | 51-75 | 需要处理 |
| 危急 (critical) | 红色 | 76-100 | 需立即处理 |

## License

MIT

---

## 支持作者

如果您觉得这个项目对您有帮助，欢迎打赏支持！
Wechat:gdgdmp
![Buy Me a Coffee](buymeacoffee.png)

**Buy me a coffee (crypto)**

| 币种 | 地址 |
|------|------|
| BTC | `bc1qc0f5tv577z7yt59tw8sqaq3tey98xehy32frzd` |
| ETH / USDT | `0x3b7b6c47491e4778157f0756102f134d05070704` |
| SOL | `6Xuk373zc6x6XWcAAuqvbWW92zabJdCmN3CSwpsVM6sd` |
