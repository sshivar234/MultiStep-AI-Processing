// ============================================================================
// TYPE DEFINITIONS - Pre-written for AI-assisted development
// Use these types but focus on implementing the logic, not defining interfaces
// ============================================================================

export type WorkflowStatus = 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';
export type StepStatus = 'pending' | 'running' | 'completed' | 'failed' | 'skipped' | 'retrying';
export type ResourceType = 'gpu' | 'cpu' | 'memory' | 'storage' | 'network';
export type ErrorType = 'timeout' | 'resource_limit' | 'validation_error' | 'network_error' | 'system_error';

export interface WorkflowStep {
  id: string;
  name: string;
  function: string;
  dependsOn: string[];
  timeout: number;
  retryCount: number;
  resourceRequirements: ResourceRequirement[];
  status: StepStatus;
  startTime?: number;
  endTime?: number;
  output?: any;
  error?: WorkflowError;
}

export interface WorkflowDefinition {
  id: string;
  name: string;
  description: string;
  version: string;
  steps: WorkflowStep[];
  maxConcurrentSteps: number;
  totalTimeout: number;
  costBudget: number;
}

export interface WorkflowExecution {
  id: string;
  workflowId: string;
  status: WorkflowStatus;
  startTime: number;
  endTime?: number;
  steps: Map<string, WorkflowStepExecution>;
  totalCost: number;
  resourceUsage: ResourceUsage[];
  errors: WorkflowError[];
}

export interface WorkflowStepExecution {
  stepId: string;
  status: StepStatus;
  attempt: number;
  startTime?: number;
  endTime?: number;
  resourceAllocation?: ResourceAllocation;
  output?: any;
  logs: LogEntry[];
  error?: WorkflowError;
}

export interface ResourceRequirement {
  type: ResourceType;
  amount: number;
  unit: string;
}

export interface ResourceAllocation {
  type: ResourceType;
  allocated: number;
  used: number;
  cost: number;
  instanceId: string;
}

export interface ResourceUsage {
  type: ResourceType;
  totalAllocated: number;
  totalUsed: number;
  totalCost: number;
  peakUsage: number;
  utilizationPercentage: number;
}

export interface WorkflowError {
  type: ErrorType;
  message: string;
  stepId?: string;
  timestamp: number;
  retryable: boolean;
  context?: any;
}

export interface LogEntry {
  timestamp: number;
  level: 'debug' | 'info' | 'warn' | 'error';
  message: string;
  stepId?: string;
  context?: any;
}

export interface AlertRule {
  id: string;
  name: string;
  condition: string;
  threshold: number;
  action: 'email' | 'slack' | 'webhook';
  enabled: boolean;
}

export interface PerformanceMetrics {
  executionId: string;
  totalDuration: number;
  parallelEfficiency: number;
  resourceUtilization: number;
  costEfficiency: number;
  errorRate: number;
  throughput: number;
}

export interface ConfigEnvironment {
  name: string;
  resourceLimits: Record<ResourceType, number>;
  costLimits: Record<string, number>;
  retryPolicies: Record<string, RetryPolicy>;
  featureFlags: Record<string, boolean>;
}

export interface RetryPolicy {
  maxAttempts: number;
  backoffStrategy: 'linear' | 'exponential' | 'fixed';
  baseDelay: number;
  maxDelay: number;
  retryableErrors: ErrorType[];
}

// Mock function definitions for the challenge
export interface MockFunctionDefinition {
  id: string;
  name: string;
  description: string;
  runtime: 'python' | 'nodejs' | 'custom';
  baseExecutionTime: number; // milliseconds
  failureRate: number; // 0.0 to 1.0
  resourceUsage: ResourceRequirement[];
  dependencies: string[];
}

export interface WorkflowTemplate {
  id: string;
  name: string;
  category: string;
  description: string;
  steps: Omit<WorkflowStep, 'status' | 'startTime' | 'endTime' | 'output' | 'error'>[];
  estimatedDuration: number;
  estimatedCost: number;
}

export interface ResourceManagerState {
  readonly availableResources: ReadonlyMap<ResourceType, number>;
  readonly allocatedResources: ReadonlyMap<string, readonly ResourceAllocation[]>;
  readonly resourcePricing: ReadonlyMap<ResourceType, number>;
  readonly resourceQueue: readonly ResourceRequest[];
  readonly totalCosts: ReadonlyMap<string, number>;
}

export interface ResourceRequest {
  readonly executionId: string;
  readonly stepId: string;
  readonly requirements: readonly ResourceRequirement[];
  readonly priority: number;
  readonly timeout: number;
  readonly requestTime: number;
}

export interface CostOptimization {
  readonly type: 'schedule_shift' | 'resource_consolidation' | 'instance_type_change';
  readonly description: string;
  readonly estimatedSavings: number;
  readonly implementation: string;
  readonly risk: 'low' | 'medium' | 'high';
}

export interface ErrorHandlerState {
  readonly errorHistory: readonly WorkflowError[];
  readonly retryPolicies: ReadonlyMap<string, RetryPolicy>;
  readonly circuitBreakers: ReadonlyMap<string, CircuitBreakerState>;
}

export interface CircuitBreakerState {
  readonly isOpen: boolean;
  readonly failureCount: number;
  readonly lastFailureTime: number;
  readonly consecutiveFailures: number;
}

export interface WorkflowEngineState {
  readonly activeExecutions: ReadonlyMap<string, WorkflowExecution>;
  readonly executionHistory: readonly WorkflowExecution[];
  readonly eventListeners: ReadonlyMap<string, readonly Function[]>;
}