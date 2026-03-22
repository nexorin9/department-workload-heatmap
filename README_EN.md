# Department Workload Heatmap

Integrates HIS real-time data (registration, admissions/discharges, bed occupancy) and uses AI to infer the real workload pressure of each department, generating visual heatmaps and daily reports to assist department heads and managers in quick decision-making.

## Features

- **Real-time Data Collection**: Retrieves real-time data from HIS system including registration, admissions/discharges, and bed occupancy
- **Pressure Index Calculation**: Calculates department workload pressure index (0-100) based on multi-dimensional indicators
- **Heatmap Visualization**: Department grid heatmap with colors from green to red for intuitive pressure level display
- **3-7 Day Trend Prediction**: Linear regression prediction based on historical data
- **Pressure Source Attribution**: Intelligent diagnosis of pressure sources (patient surge, bed shortage, staff shortage)
- **Suggestion Generation**: Automatically generates handling suggestions based on pressure sources
- **CLI Batch Analysis**: Supports command-line batch analysis of all departments
- **Web Interface Details**: Interactive web interface for viewing department details
- **Alert Mechanism**: Automatic alerts when pressure exceeds threshold

## Tech Stack

- **Language**: TypeScript
- **Runtime**: Node.js 20+
- **Web Framework**: Express + EJS
- **Charts**: Chart.js
- **CLI**: Commander.js
- **Build**: tsc

## Directory Structure

```
department-workload-heatmap/
├── src/
│   ├── cli/              # CLI command entry
│   ├── web/              # Web server
│   │   ├── public/       # Static assets
│   │   │   ├── css/       # Stylesheets
│   │   │   └── js/        # Frontend scripts
│   │   └── views/         # EJS templates
│   ├── analyzer/          # Pressure calculation engine
│   ├── predictor/         # Trend prediction
│   ├── explainer/         # Attribution analysis and suggestions
│   ├── data/              # Data collection and storage
│   ├── alerts/            # Alert mechanism
│   ├── config.ts          # Configuration management
│   └── types.ts           # Type definitions
├── data/                  # Data storage directory
│   └── history/           # Historical data
├── package.json
├── tsconfig.json
└── README.md
```

## Installation

### Environment Requirements

- Node.js 20+
- npm

### Install Dependencies

```bash
npm install
```

### Configuration

Copy `.env.example` to `.env` and modify the configuration as needed:

```bash
cp .env.example .env
```

### Build

```bash
npm run build
```

## Usage Examples

### CLI Batch Analysis

```bash
# Analyze all departments
npm run cli -- analyze --all

# Analyze specific department
npm run cli -- analyze emergency

# Generate analysis report
npm run cli -- report emergency

# Predict trends
npm run cli -- predict emergency --days 7
```

### Start Web Server

```bash
npm run web
```

Access http://localhost:3000/web to view the heatmap.

### API Endpoints

- `GET /api/workload` - Get current pressure data for all departments
- `GET /api/workload/:id` - Get details for specific department
- `GET /api/trend/:id` - Get predicted trends for specific department
- `GET /api/report/:id` - Get complete analysis report

## Pressure Level Guide

| Level | Color | Pressure Index | Description |
|-------|-------|----------------|-------------|
| Low | Green | 0-25 | Department operating normally |
| Medium | Yellow | 26-50 | Needs attention |
| High | Orange | 51-75 | Requires handling |
| Critical | Red | 76-100 | Requires immediate action |

## License

MIT

---

## Support the Author

If you find this project helpful, feel free to buy me a coffee! ☕

![Buy Me a Coffee](buymeacoffee.png)

**Buy me a coffee (crypto)**

| Chain | Address |
|-------|---------|
| BTC | `bc1qc0f5tv577z7yt59tw8sqaq3tey98xehy32frzd` |
| ETH / USDT | `0x3b7b6c47491e4778157f0756102f134d05070704` |
| SOL | `6Xuk373zc6x6XWcAAuqvbWW92zabJdCmN3CSwpsVM6sd` |
