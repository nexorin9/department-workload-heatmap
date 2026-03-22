/**
 * 科室工作量晴雨表 - Express Web 服务端
 */

import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { getConfig } from '../config.js';
import { getWorkloadAnalyzer } from '../analyzer/workload-analyzer.js';
import { trendPredictor } from '../predictor/trend-predictor.js';
import { ReportGenerator } from '../explainer/report-generator.js';
import { DEPARTMENT_IDS, DEPARTMENT_INFO } from '../data/sample-data.js';
import { Alerter } from '../alerts/alerter.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const config = getConfig();
const app = express();
const alerter = new Alerter();

// EJS configuration
app.set('view engine', 'ejs');
// Views are in src/web/views - resolve path from dist/web/server.js -> ../../src/web/views
const viewsPath = path.resolve(__dirname, '../../src/web/views');
app.set('views', viewsPath);

// Middleware
app.use(express.json());

// Request logging middleware
app.use((req: Request, _res: Response, next: NextFunction) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// CORS middleware for development
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  next();
});

// Health check endpoint
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

/**
 * GET /api/workload
 * Returns all departments' current pressure data
 */
app.get('/api/workload', async (_req: Request, res: Response) => {
  try {
    const analyzer = getWorkloadAnalyzer();
    const workloads = await analyzer.analyzeAllDepartments();

    // 集成告警检查
    alerter.check(workloads);

    res.json({
      success: true,
      timestamp: new Date().toISOString(),
      count: workloads.length,
      data: workloads,
    });
  } catch (error) {
    console.error('Error fetching workload data:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch workload data',
      message: error instanceof Error ? error.message : String(error),
    });
  }
});

/**
 * GET /api/workload/:id
 * Returns specified department details
 */
app.get('/api/workload/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Validate department ID
    if (!DEPARTMENT_IDS.includes(id)) {
      res.status(404).json({
        success: false,
        error: 'Department not found',
        message: `Department "${id}" not found. Available: ${DEPARTMENT_IDS.join(', ')}`,
      });
      return;
    }

    const analyzer = getWorkloadAnalyzer();
    const workload = await analyzer.analyzeDepartment(id);

    // Get history data for context
    const history = await analyzer.getDepartmentHistory(id, 14);

    // 集成告警检查（单科室也检查）
    alerter.check([workload]);

    res.json({
      success: true,
      timestamp: new Date().toISOString(),
      data: workload,
      history: history.slice(-14), // Last 14 days
    });
  } catch (error) {
    console.error(`Error fetching workload for department ${req.params.id}:`, error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch department workload',
      message: error instanceof Error ? error.message : String(error),
    });
  }
});

/**
 * GET /api/trend/:id
 * Returns specified department's prediction trend (3-7 days)
 */
app.get('/api/trend/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const days = parseInt(req.query.days as string) || 7;

    // Validate department ID
    if (!DEPARTMENT_IDS.includes(id)) {
      res.status(404).json({
        success: false,
        error: 'Department not found',
        message: `Department "${id}" not found. Available: ${DEPARTMENT_IDS.join(', ')}`,
      });
      return;
    }

    // Validate days range
    if (days < 3 || days > 7) {
      res.status(400).json({
        success: false,
        error: 'Invalid days parameter',
        message: 'Days must be between 3 and 7',
      });
      return;
    }

    const trend = await trendPredictor.predict(id, days);

    if (!trend) {
      res.status(404).json({
        success: false,
        error: 'Insufficient historical data',
        message: 'Not enough historical data for prediction (minimum 7 days required)',
        departmentId: id,
      });
      return;
    }

    res.json({
      success: true,
      timestamp: new Date().toISOString(),
      data: trend,
      predictionInfo: trendPredictor.getPredictionInfo(trend),
    });
  } catch (error) {
    console.error(`Error fetching trend for department ${req.params.id}:`, error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch trend data',
      message: error instanceof Error ? error.message : String(error),
    });
  }
});

/**
 * GET /api/report/:id
 * Returns complete analysis report for specified department
 */
app.get('/api/report/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Validate department ID
    if (!DEPARTMENT_IDS.includes(id)) {
      res.status(404).json({
        success: false,
        error: 'Department not found',
        message: `Department "${id}" not found. Available: ${DEPARTMENT_IDS.join(', ')}`,
      });
      return;
    }

    const analyzer = getWorkloadAnalyzer();
    const workload = await analyzer.analyzeDepartment(id);

    const reportGenerator = new ReportGenerator();
    const report = reportGenerator.generateReport(workload);

    res.json({
      success: true,
      timestamp: new Date().toISOString(),
      data: report,
    });
  } catch (error) {
    console.error(`Error generating report for department ${req.params.id}:`, error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate report',
      message: error instanceof Error ? error.message : String(error),
    });
  }
});

/**
 * GET /api/departments
 * Returns list of all department IDs and names
 */
app.get('/api/departments', (_req: Request, res: Response) => {
  res.json({
    success: true,
    data: DEPARTMENT_INFO,
  });
});

// Redirect root to web UI
app.get('/', (_req: Request, res: Response) => {
  res.redirect('/web');
});

// Render index page from EJS template
app.get('/web', (_req: Request, res: Response) => {
  res.render('index');
});

// Static file serving for web UI at /web/static/* path
// Static files (css, js, images) are in src/web/public
const srcWebPublicPath = path.resolve(__dirname, '../../src/web/public');
app.use('/web/static', express.static(srcWebPublicPath));

// 404 handler
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'Not found',
    message: 'The requested endpoint does not exist',
  });
});

// Error handler
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    message: err.message,
  });
});

// Start server
const PORT = config.port;

app.listen(PORT, () => {
  console.log(`\n========================================`);
  console.log(`🏥 科室工作量晴雨表 Web 服务已启动`);
  console.log(`========================================`);
  console.log(`🌐 Web UI: http://localhost:${PORT}/web`);
  console.log(`📊 API: http://localhost:${PORT}/api/workload`);
  console.log(`🔍 Health: http://localhost:${PORT}/api/health`);
  console.log(`========================================\n`);
});

export default app;