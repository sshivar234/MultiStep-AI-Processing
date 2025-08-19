# BuildFunctions Workflow Orchestrator

## AI-Assisted Coding Challenge

Hi! This is a comprehensive coding challenge that simulates building a production-grade workflow orchestration system for BuildFunctions' serverless AI platform.

**Time Limit: 60 minutes**

**AI Assistance:** You're encouraged to use AI tools (ChatGPT, Claude, Copilot, etc.) to help with implementation. This challenge tests your ability to architect and build complex systems with AI assistance.

---

## Challenge Overview

You'll build a **Serverless Workflow Orchestrator** that manages multi-step AI processing pipelines, similar to how BuildFunctions orchestrates GPU workloads in production.

**Core Focus:** System architecture, error handling, resource management, and production engineering patterns.

## The System You're Building

Imagine BuildFunctions needs to process complex AI workflows like:

1. **Document Processing Pipeline:**
   - Upload document → Extract text → Analyze sentiment → Generate summary → Store results
   
2. **Image Processing Pipeline:**
   - Upload images → Resize → Apply AI filters → Generate descriptions → Create thumbnails

3. **Data Analysis Pipeline:**
   - Ingest data → Clean/validate → Run ML models → Generate insights → Send alerts

Your orchestrator manages these workflows with:
- **Parallel execution** where possible
- **Error handling** and retries for failed steps
- **Resource optimization** to minimize GPU costs
- **Real-time monitoring** and alerting
- **Configuration management** for different environments

## Task Breakdown

You'll implement these core components:

### 1. Workflow Engine (`src/WorkflowEngine.ts`)
- Define and execute multi-step workflows
- Handle step dependencies and parallel execution
- Manage workflow state (pending → running → completed → failed)

### 2. Resource Manager (`src/ResourceManager.ts`)
- Optimize GPU allocation across workflows
- Implement cost tracking and budget limits
- Handle resource contention and queuing

### 3. Error Handler (`src/ErrorHandler.ts`)
- Retry failed steps with exponential backoff
- Route different error types to appropriate handlers
- Implement circuit breakers for failing services

### 4. Monitoring Dashboard (`src/MonitoringDashboard.ts`)
- Real-time workflow visualization
- Performance metrics and alerting
- Historical analytics and reporting

### 5. Configuration Manager (`src/ConfigManager.ts`)
- Environment-specific settings (dev/staging/prod)
- Feature flags and A/B testing
- Dynamic configuration updates

## Instructions for running:

```bash
npm install
npm run build
```

For development with hot reloading:
```bash
npm run dev
```

Then run the test file with Node.js:
```bash
npm run start
```

## Requirements

### Core Functionality (Required)
1. **Multi-step Workflows**: Execute workflows with 3-5 steps
2. **Dependency Management**: Handle step dependencies correctly
3. **Error Handling**: Retry failed steps, handle timeouts
4. **Resource Management**: Track and optimize resource usage
5. **Real-time Updates**: Live dashboard showing workflow status

### Advanced Features (If Time Permits)
6. **Parallel Execution**: Run independent steps concurrently
7. **Cost Optimization**: Minimize resource usage and costs
8. **Alerting System**: Notify on failures or threshold breaches
9. **Configuration Management**: Support multiple environments
10. **Performance Analytics**: Historical metrics and insights

## Sample Workflows (Pre-defined)

### Document Processing Workflow
```javascript
const documentWorkflow = {
  id: "doc-process-v1",
  steps: [
    { id: "extract", function: "text-extractor", timeout: 30 },
    { id: "analyze", function: "sentiment-analyzer", dependsOn: ["extract"] },
    { id: "summarize", function: "text-summarizer", dependsOn: ["extract"] },
    { id: "store", function: "data-store", dependsOn: ["analyze", "summarize"] }
  ]
};
```

### Image Processing Workflow
```javascript
const imageWorkflow = {
  id: "image-process-v1",
  steps: [
    { id: "resize", function: "image-resizer", timeout: 15 },
    { id: "filter", function: "ai-filter", dependsOn: ["resize"] },
    { id: "describe", function: "image-captioner", dependsOn: ["resize"] },
    { id: "thumbnail", function: "thumbnail-generator", dependsOn: ["filter"] }
  ]
};
```

## Technical Architecture

This challenge mirrors real production challenges:

- **Distributed Systems**: Managing workflows across multiple services
- **Resource Management**: Optimizing expensive GPU resources
- **Fault Tolerance**: Handling failures gracefully in production
- **Observability**: Monitoring and debugging complex systems
- **Configuration**: Managing different environments and feature flags

Your implementation should demonstrate understanding of these production engineering concepts.

## Getting Started

1. Review the starter code in `/src` - all TypeScript interfaces are provided
2. Start with the `WorkflowEngine` - get basic workflow execution working
3. Add error handling and retries
4. Implement resource management
5. Build the monitoring dashboard
6. Add configuration management if time permits

# Important
In addition to implementing main.py, please copy the console logs (if you have any) into a file in the current directory `test.log`.