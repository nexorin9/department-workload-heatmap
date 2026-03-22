/**
 * 科室工作量晴雨表 - 前端交互逻辑
 * 调用 API 获取数据、渲染热力图、绑定弹窗事件、自动刷新
 */

(function() {
  'use strict';

  // API base URL
  const API_BASE = '/api';

  // Auto-refresh interval (default 5 minutes)
  let autoRefreshInterval = 5 * 60 * 1000;
  let refreshTimer = null;

  // Trend chart instance (for cleanup)
  window.trendChartInstance = null;

  // ============================================
  // 工具函数
  // ============================================

  /**
   * 获取压力等级
   * @param {number} index - 压力指数
   * @returns {'low'|'medium'|'high'|'critical'}
   */
  function getPressureLevel(index) {
    if (index < 0.4) return 'low';
    if (index < 0.7) return 'medium';
    if (index < 1.0) return 'high';
    return 'critical';
  }

  /**
   * 获取压力等级中文文本
   * @param {string} level
   * @returns {string}
   */
  function getPressureLevelText(level) {
    const texts = {
      low: '正常',
      medium: '轻度',
      high: '高度',
      critical: '危急'
    };
    return texts[level] || level;
  }

  /**
   * 获取压力颜色
   * @param {string} level
   * @returns {string}
   */
  function getPressureColor(level) {
    const colors = {
      low: '#4CAF50',
      medium: '#FFC107',
      high: '#FF9800',
      critical: '#F44336'
    };
    return colors[level] || '#999';
  }

  /**
   * 获取压力图标
   * @param {string} level
   * @returns {string}
   */
  function getPressureIcon(level) {
    const icons = {
      low: '🟢',
      medium: '🟡',
      high: '🟠',
      critical: '🔴'
    };
    return icons[level] || '⚪';
  }

  /**
   * 格式化数字
   * @param {number} num
   * @returns {number}
   */
  function formatNumber(num) {
    return Math.round(num * 100) / 100;
  }

  // ============================================
  // UI 状态控制
  // ============================================

  /**
   * 显示加载中
   */
  function showLoading() {
    document.getElementById('loading').classList.add('active');
  }

  /**
   * 隐藏加载中
   */
  function hideLoading() {
    document.getElementById('loading').classList.remove('active');
  }

  /**
   * 显示错误消息
   * @param {string} message
   */
  function showError(message) {
    const el = document.getElementById('errorMessage');
    if (el) {
      el.textContent = message;
      el.classList.add('active');
      setTimeout(() => el.classList.remove('active'), 5000);
    }
  }

  /**
   * 更新刷新时间
   */
  function updateRefreshTime() {
    const el = document.getElementById('refreshTime');
    if (!el) return;

    const now = new Date();
    const timeStr = now.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
    el.textContent = `最后更新: ${timeStr}`;
  }

  // ============================================
  // 数据渲染
  // ============================================

  /**
   * 渲染统计卡片行
   * @param {Array} workloads
   */
  function renderStats(workloads) {
    const statsRow = document.getElementById('statsRow');
    if (!statsRow) return;

    const avgPressure = workloads.reduce((sum, w) => sum + w.pressureIndex, 0) / workloads.length;
    const maxPressure = Math.max(...workloads.map(w => w.pressureIndex));
    const criticalCount = workloads.filter(w => getPressureLevel(w.pressureIndex) === 'critical').length;
    const highCount = workloads.filter(w => getPressureLevel(w.pressureIndex) === 'high').length;

    statsRow.innerHTML = `
      <div class="stat-card ${avgPressure >= 0.7 ? 'danger' : avgPressure >= 0.4 ? 'warning' : 'success'}">
        <div class="stat-label">全院平均压力指数</div>
        <div class="stat-value">${formatNumber(avgPressure)}</div>
      </div>
      <div class="stat-card ${maxPressure >= 1.0 ? 'danger' : maxPressure >= 0.7 ? 'warning' : 'success'}">
        <div class="stat-label">最高压力指数</div>
        <div class="stat-value">${formatNumber(maxPressure)}</div>
      </div>
      <div class="stat-card ${criticalCount > 0 ? 'danger' : 'success'}">
        <div class="stat-label">危急科室数</div>
        <div class="stat-value">${criticalCount}</div>
      </div>
      <div class="stat-card ${highCount > 0 ? 'warning' : 'success'}">
        <div class="stat-label">高压科室数</div>
        <div class="stat-value">${highCount}</div>
      </div>
    `;
  }

  /**
   * 渲染热力图
   * @param {Array} workloads
   */
  function renderHeatmap(workloads) {
    const grid = document.getElementById('heatmapGrid');
    if (!grid) return;

    grid.innerHTML = workloads.map(workload => {
      const level = getPressureLevel(workload.pressureIndex);
      const bedOccupancyRate = workload.bedTotal > 0 ? (workload.bedOccupancy / workload.bedTotal * 100) : 0;

      return `
        <div class="department-card ${level}" onclick="window.openDepartmentModal('${workload.departmentId}')">
          <div class="dept-name">${workload.departmentName}</div>
          <div class="dept-pressure">${formatNumber(workload.pressureIndex)}</div>
          <div class="dept-level">${getPressureIcon(level)} ${getPressureLevelText(level)}</div>
          <div class="dept-details">
            候诊: ${workload.waitingCount}人 | 床位: ${bedOccupancyRate.toFixed(0)}%
          </div>
        </div>
      `;
    }).join('');
  }

  /**
   * 渲染趋势图表
   * @param {Array} history
   */
  function renderTrendChart(history) {
    const ctx = document.getElementById('trendChart');
    if (!ctx) return;

    // Destroy existing chart if any
    if (window.trendChartInstance) {
      window.trendChartInstance.destroy();
    }

    const labels = history.map(h => {
      const d = new Date(h.timestamp);
      return `${d.getMonth() + 1}/${d.getDate()}`;
    });

    const data = history.map(h => h.pressureIndex);

    window.trendChartInstance = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: '压力指数',
          data: data,
          borderColor: '#667eea',
          backgroundColor: 'rgba(102, 126, 234, 0.1)',
          fill: true,
          tension: 0.3,
          pointRadius: 4,
          pointHoverRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            callbacks: {
              label: (context) => `压力指数: ${context.parsed.y.toFixed(2)}`
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            grid: {
              color: 'rgba(0, 0, 0, 0.05)'
            }
          },
          x: {
            grid: {
              display: false
            }
          }
        }
      }
    });
  }

  // ============================================
  // 弹窗管理
  // ============================================

  /**
   * 打开科室详情弹窗
   * @param {string} deptId
   */
  async function openDepartmentModal(deptId) {
    const overlay = document.getElementById('modalOverlay');
    const modalBody = document.getElementById('modalBody');
    const modalTitle = document.getElementById('modalTitle');

    if (!overlay || !modalBody || !modalTitle) return;

    overlay.classList.add('active');

    try {
      showLoading();

      const [workloadRes, reportRes] = await Promise.all([
        fetch(`${API_BASE}/workload/${deptId}`),
        fetch(`${API_BASE}/report/${deptId}`)
      ]);

      hideLoading();

      if (!workloadRes.ok) throw new Error('获取科室数据失败');

      const workloadData = await workloadRes.json();
      const reportData = reportRes.ok ? await reportRes.json() : null;

      const workload = workloadData.data;
      const report = reportData?.data;
      const history = workloadData.history || [];

      const level = getPressureLevel(workload.pressureIndex);
      const bedOccupancyRate = workload.bedTotal > 0 ? (workload.bedOccupancy / workload.bedTotal * 100) : 0;

      modalTitle.textContent = workload.departmentName;

      // Build modal content
      let html = `
        <div class="modal-section">
          <h3>压力指数</h3>
          <div class="pressure-gauge">
            <div class="gauge-circle ${level}">
              <div class="gauge-value">${formatNumber(workload.pressureIndex)}</div>
              <div class="gauge-label">${getPressureLevelText(level)}</div>
            </div>
            <div class="gauge-info">
              <div class="gauge-info-item">
                <span class="gauge-info-label">挂号量</span>
                <span class="gauge-info-value">${workload.registrationCount}</span>
              </div>
              <div class="gauge-info-item">
                <span class="gauge-info-label">候诊量</span>
                <span class="gauge-info-value">${workload.waitingCount}</span>
              </div>
              <div class="gauge-info-item">
                <span class="gauge-info-label">床位占用</span>
                <span class="gauge-info-value">${workload.bedOccupancy}/${workload.bedTotal} (${bedOccupancyRate.toFixed(0)}%)</span>
              </div>
              <div class="gauge-info-item">
                <span class="gauge-info-label">平均等待时间</span>
                <span class="gauge-info-value">${workload.avgWaitTime} 分钟</span>
              </div>
            </div>
          </div>
        </div>
      `;

      // Trend chart section
      if (history.length > 0) {
        html += `
          <div class="modal-section">
            <h3>14天压力趋势</h3>
            <div class="chart-container">
              <canvas id="trendChart"></canvas>
            </div>
          </div>
        `;
      }

      // Pressure sources section
      if (report && report.pressureSources && report.pressureSources.length > 0) {
        const sourceIcons = {
          patient_surge: '👥',
          bed_shortage: '🛏️',
          staff_shortage: '👨‍⚕️'
        };

        html += `
          <div class="modal-section">
            <h3>压力来源</h3>
            <div class="sources-list">
              ${report.pressureSources.map(source => `
                <div class="source-item">
                  <span class="source-icon">${sourceIcons[source.type] || '📊'}</span>
                  <span class="source-text">${source.description}</span>
                  <span class="source-severity">+${(source.severity * 100).toFixed(0)}%</span>
                </div>
              `).join('')}
            </div>
          </div>
        `;

        // Recommendations section
        if (report.recommendations && report.recommendations.length > 0) {
          html += `
            <div class="modal-section">
              <h3>处理建议</h3>
              <div class="recommendations-list">
                ${report.recommendations.map((rec, i) => `
                  <div class="recommendation-item ${i === 0 ? 'critical' : ''}">
                    <span class="recommendation-icon">💡</span>
                    <span class="recommendation-text">${rec}</span>
                  </div>
                `).join('')}
              </div>
            </div>
          `;
        }
      } else {
        html += `
          <div class="modal-section">
            <h3>压力来源</h3>
            <p style="color: #666; font-size: 13px;">当前压力指数正常，无明显异常来源。</p>
          </div>
        `;
      }

      modalBody.innerHTML = html;

      // Render trend chart after DOM is updated
      if (history.length > 0) {
        renderTrendChart(history);
      }

    } catch (error) {
      hideLoading();
      modalBody.innerHTML = `
        <div style="text-align: center; padding: 40px; color: #666;">
          <p>加载失败: ${error.message}</p>
          <button onclick="window.openDepartmentModal('${deptId}')" style="margin-top: 16px; padding: 8px 16px; background: #667eea; color: white; border: none; border-radius: 6px; cursor: pointer;">重试</button>
        </div>
      `;
    }
  }

  /**
   * 关闭弹窗
   */
  function closeModal() {
    const overlay = document.getElementById('modalOverlay');
    if (overlay) {
      overlay.classList.remove('active');
    }

    // Destroy chart when closing modal
    if (window.trendChartInstance) {
      window.trendChartInstance.destroy();
      window.trendChartInstance = null;
    }
  }

  // ============================================
  // 数据加载
  // ============================================

  /**
   * 从 API 加载数据
   * @returns {Promise<void>}
   */
  async function loadData() {
    showLoading();

    try {
      const response = await fetch(`${API_BASE}/workload`);

      if (!response.ok) {
        throw new Error('获取数据失败');
      }

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.error || '获取数据失败');
      }

      const workloads = result.data;

      // Render UI
      updateRefreshTime();
      renderStats(workloads);
      renderHeatmap(workloads);

    } catch (error) {
      showError(error.message);
      console.error('Load data error:', error);
    } finally {
      hideLoading();
    }
  }

  // ============================================
  // 自动刷新
  // ============================================

  /**
   * 设置自动刷新间隔
   * @param {number} minutes - 分钟数
   */
  function setAutoRefreshInterval(minutes) {
    // Clear existing timer
    if (refreshTimer) {
      clearInterval(refreshTimer);
      refreshTimer = null;
    }

    autoRefreshInterval = minutes * 60 * 1000;

    // Set new timer if interval > 0
    if (autoRefreshInterval > 0) {
      refreshTimer = setInterval(loadData, autoRefreshInterval);
    }
  }

  /**
   * 启动自动刷新
   */
  function startAutoRefresh() {
    setAutoRefreshInterval(autoRefreshInterval / 60000);
  }

  // ============================================
  // 事件绑定
  // ============================================

  /**
   * 绑定全局事件
   */
  function bindEvents() {
    // Close modal on overlay click
    const overlay = document.getElementById('modalOverlay');
    if (overlay) {
      overlay.addEventListener('click', (e) => {
        if (e.target === e.currentTarget) {
          closeModal();
        }
      });
    }

    // Close modal on Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeModal();
      }
    });
  }

  // ============================================
  // 初始化
  // ============================================

  /**
   * 初始化应用
   */
  function init() {
    // Bind events
    bindEvents();

    // Initial data load
    loadData();

    // Start auto-refresh
    startAutoRefresh();
  }

  // Expose functions to window for inline event handlers
  window.openDepartmentModal = openDepartmentModal;
  window.closeModal = closeModal;
  window.loadData = loadData;

  // Make setAutoRefreshInterval available for external configuration
  window.setAutoRefreshInterval = setAutoRefreshInterval;

  // Initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
