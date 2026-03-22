# 科室工作量晴雨表 - API 文档

## 概述

科室工作量晴雨表提供 RESTful API 接口，用于获取各科室的工作量压力数据、趋势预测和完整分析报告。

**基础 URL**: `http://localhost:3000`

**认证**: 当前版本无需认证（开发模式）

---

## 健康检查

### GET /api/health

服务健康检查接口。

**响应示例**:
```json
{
  "status": "ok",
  "timestamp": "2026-03-23T10:30:00.000Z"
}
```

---

## 科室列表

### GET /api/departments

获取所有科室的 ID 和名称列表。

**响应示例**:
```json
{
  "success": true,
  "data": [
    {
      "departmentId": "emergency",
      "departmentName": "急诊科",
      "bedTotal": 30
    },
    {
      "departmentId": "internal_medicine",
      "departmentName": "内科",
      "bedTotal": 80
    },
    {
      "departmentId": "surgery",
      "departmentName": "外科",
      "bedTotal": 60
    },
    {
      "departmentId": "pediatrics",
      "departmentName": "儿科",
      "bedTotal": 50
    },
    {
      "departmentId": "cardiology",
      "departmentName": "心内科",
      "bedTotal": 40
    },
    {
      "departmentId": "oncology",
      "departmentName": "肿瘤科",
      "bedTotal": 45
    },
    {
      "departmentId": "orthopedics",
      "departmentName": "骨科",
      "bedTotal": 35
    }
  ]
}
```

---

## 工作量数据

### GET /api/workload

获取所有科室的当前压力数据。

**响应示例**:
```json
{
  "success": true,
  "timestamp": "2026-03-23T10:30:00.000Z",
  "count": 7,
  "data": [
    {
      "departmentId": "emergency",
      "departmentName": "急诊科",
      "registrationCount": 156,
      "waitingCount": 32,
      "admissionCount": 18,
      "dischargeCount": 14,
      "bedOccupancy": 28,
      "bedTotal": 30,
      "operationCount": 10,
      "avgWaitTime": 58,
      "pressureIndex": 1.35,
      "timestamp": "2026-03-23T00:00:00.000Z"
    }
  ]
}
```

### GET /api/workload/:id

获取指定科室的详细信息，包含最近 14 天历史数据。

**路径参数**:
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| id | string | 是 | 科室 ID |

**可用科室 ID**: `emergency`, `internal_medicine`, `surgery`, `pediatrics`, `cardiology`, `oncology`, `orthopedics`

**响应示例**:
```json
{
  "success": true,
  "timestamp": "2026-03-23T10:30:00.000Z",
  "data": {
    "departmentId": "emergency",
    "departmentName": "急诊科",
    "registrationCount": 156,
    "waitingCount": 32,
    "admissionCount": 18,
    "dischargeCount": 14,
    "bedOccupancy": 28,
    "bedTotal": 30,
    "operationCount": 10,
    "avgWaitTime": 58,
    "pressureIndex": 1.35,
    "timestamp": "2026-03-23T00:00:00.000Z"
  },
  "history": [
    {
      "departmentId": "emergency",
      "departmentName": "急诊科",
      "registrationCount": 145,
      "waitingCount": 28,
      "admissionCount": 16,
      "dischargeCount": 13,
      "bedOccupancy": 26,
      "bedTotal": 30,
      "operationCount": 9,
      "avgWaitTime": 52,
      "pressureIndex": 1.22,
      "timestamp": "2026-03-22T00:00:00.000Z"
    }
  ]
}
```

**错误响应** (404):
```json
{
  "success": false,
  "error": "Department not found",
  "message": "Department \"unknown\" not found. Available: emergency, internal_medicine, surgery, pediatrics, cardiology, oncology, orthopedics"
}
```

---

## 趋势预测

### GET /api/trend/:id

获取指定科室的 3-7 天压力趋势预测。

**路径参数**:
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| id | string | 是 | 科室 ID |

**查询参数**:
| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| days | number | 7 | 预测天数（3-7） |

**响应示例**:
```json
{
  "success": true,
  "timestamp": "2026-03-23T10:30:00.000Z",
  "data": {
    "departmentId": "emergency",
    "timestamps": [
      "2026-03-09T00:00:00.000Z",
      "2026-03-10T00:00:00.000Z",
      "2026-03-11T00:00:00.000Z",
      "2026-03-12T00:00:00.000Z",
      "2026-03-13T00:00:00.000Z",
      "2026-03-14T00:00:00.000Z",
      "2026-03-15T00:00:00.000Z",
      "2026-03-16T00:00:00.000Z",
      "2026-03-17T00:00:00.000Z",
      "2026-03-18T00:00:00.000Z",
      "2026-03-19T00:00:00.000Z",
      "2026-03-20T00:00:00.000Z",
      "2026-03-21T00:00:00.000Z",
      "2026-03-22T00:00:00.000Z",
      "2026-03-23T00:00:00.000Z",
      "2026-03-24T00:00:00.000Z",
      "2026-03-24T00:00:00.000Z",
      "2026-03-25T00:00:00.000Z",
      "2026-03-26T00:00:00.000Z",
      "2026-03-27T00:00:00.000Z",
      "2026-03-27T00:00:00.000Z",
      "2026-03-28T00:00:00.000Z",
      "2026-03-29T00:00:00.000Z"
    ],
    "pressureIndices": [0.95, 1.02, 1.08, 1.15, 1.12, 1.05, 0.98, 1.10, 1.18, 1.22, 1.28, 1.32, 1.35, 1.38],
    "predictions": [1.40, 1.42, 1.45],
    "confidence": [0.85, 0.80, 0.75]
  },
  "predictionInfo": {
    "predictedTrend": "rising",
    "avgPrediction": 1.42,
    "confidenceLevel": "medium",
    "warning": null
  }
}
```

**predictionInfo 字段说明**:
| 字段 | 类型 | 说明 |
|------|------|------|
| predictedTrend | string | 预测趋势：`rising`、`falling`、`stable` |
| avgPrediction | number | 预测期间平均压力指数 |
| confidenceLevel | string | 置信水平：`high`、`medium`、`low` |
| warning | string | 警告信息（如有） |

**错误响应** (400):
```json
{
  "success": false,
  "error": "Invalid days parameter",
  "message": "Days must be between 3 and 7"
}
```

**错误响应** (404 - 数据不足):
```json
{
  "success": false,
  "error": "Insufficient historical data",
  "message": "Not enough historical data for prediction (minimum 7 days required)",
  "departmentId": "emergency"
}
```

---

## 分析报告

### GET /api/report/:id

获取指定科室的完整分析报告，包含压力来源归因和处置建议。

**路径参数**:
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| id | string | 是 | 科室 ID |

**响应示例**:
```json
{
  "success": true,
  "timestamp": "2026-03-23T10:30:00.000Z",
  "data": {
    "departmentId": "emergency",
    "pressureIndex": 1.35,
    "pressureSources": [
      {
        "type": "patient_surge",
        "severity": 1.30,
        "description": "候诊量超标：实际 32 人，基准 25 人，超出 28%"
      },
      {
        "type": "staff_shortage",
        "severity": 1.29,
        "description": "平均等待时间偏高：实际 58 分钟，基准 45 分钟，超出 29%"
      }
    ],
    "recommendations": [
      "建议增加出诊医生或限号分流",
      "建议调整排班或临时调配人员"
    ],
    "generatedAt": "2026-03-23T10:30:00.000Z"
  }
}
```

**pressureSources.type 可选值**:
| 类型 | 说明 |
|------|------|
| `patient_surge` | 患者激增 |
| `bed_shortage` | 床位不足 |
| `staff_shortage` | 人员不足 |

**错误响应** (404):
```json
{
  "success": false,
  "error": "Department not found",
  "message": "Department \"unknown\" not found. Available: emergency, internal_medicine, surgery, pediatrics, cardiology, oncology, orthopedics"
}
```

---

## 数据结构

### DepartmentWorkload

| 字段 | 类型 | 说明 |
|------|------|------|
| departmentId | string | 科室唯一标识 |
| departmentName | string | 科室名称 |
| registrationCount | number | 当日挂号量 |
| waitingCount | number | 当前候诊量 |
| admissionCount | number | 当日入院量 |
| dischargeCount | number | 当日出院量 |
| bedOccupancy | number | 当前占用床位数 |
| bedTotal | number | 床位总数 |
| operationCount | number | 当日手术量 |
| avgWaitTime | number | 平均等待时间（分钟） |
| pressureIndex | number | 压力指数（计算值） |
| timestamp | string | 数据时间戳（ISO 8601） |

### PressureSource

| 字段 | 类型 | 说明 |
|------|------|------|
| type | string | 压力来源类型 |
| severity | number | 严重程度（实际值/基准值） |
| description | string | 详细描述 |

---

## 压力指数说明

压力指数计算公式：

```
压力指数 = 0.25 × 挂号压力 + 0.25 × 候诊压力 + 0.20 × 床位压力 + 0.15 × 手术压力 + 0.15 × 等待时间压力
```

各维度压力 = 实际值 / 基准值

**压力等级划分**:
| 等级 | 范围 | 说明 |
|------|------|------|
| low | < 0.8 | 正常偏低 |
| medium | 0.8 - 1.0 | 正常 |
| high | 1.0 - 1.3 | 轻度高压 |
| critical | > 1.3 | 严重高压 |

---

## 错误码

| HTTP 状态码 | 说明 |
|-------------|------|
| 200 | 成功 |
| 400 | 请求参数错误 |
| 404 | 资源不存在 |
| 500 | 服务器内部错误 |
