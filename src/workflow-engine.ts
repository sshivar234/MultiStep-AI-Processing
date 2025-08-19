// ============================================================================
// WORKFLOW ENGINE
// Core orchestration logic - YOUR MAIN IMPLEMENTATION TASK
// ============================================================================

import type { 
  WorkflowDefinition, 
  WorkflowExecution, 
  WorkflowStepExecution,
  WorkflowStatus,
  StepStatus,
  WorkflowError,
  LogEntry,
  PerformanceMetrics,
  WorkflowEngineState,
  WorkflowStep,
  ResourceAllocation
} from './types.js';

export const createWorkflowEngine = (): WorkflowEngineState => ({
  activeExecutions: new Map(),
  executionHistory: [],
  eventListeners: new Map(),
});

export const executeWorkflow = async (
  state: WorkflowEngineState,
  workflow: WorkflowDefinition,
  resourceManagerState: any
): Promise<{ state: WorkflowEngineState; executionId: string }> => {
  const executionId = `${workflow.id}-${Date.now()}`;
  const startTime = Date.now();
  
  // Create execution context
  const execution: WorkflowExecution = {
    id: executionId,
    workflowId: workflow.id,
    status: 'pending',
    startTime,
    steps: new Map(),
    totalCost: 0,
    resourceUsage: [],
    errors: [],
  };

  // Initialize step executions
  for (const step of workflow.steps) {
    const stepExecution: WorkflowStepExecution = {
      stepId: step.id,
      status: 'pending',
      attempt: 0,
      logs: [],
      startTime: undefined,
      endTime: undefined,
      resourceAllocation: undefined,
      output: undefined,
      error: undefined,
    };
    execution.steps.set(step.id, stepExecution);
  }

  // Update state
  const newActiveExecutions = new Map(state.activeExecutions);
  newActiveExecutions.set(executionId, execution);
  
  const newState: WorkflowEngineState = {
    ...state,
    activeExecutions: newActiveExecutions,
  };

  // Start execution
  execution.status = 'running';
  newActiveExecutions.set(executionId, execution);
  
  console.log(`🚀 Starting workflow: ${workflow.name} (${workflow.id})`);
  console.log(`📋 Total steps: ${workflow.steps.length}, Max concurrent: ${workflow.maxConcurrentSteps}`);
  
  // Execute workflow steps
  const finalState = await executeWorkflowSteps(newState, executionId, workflow, resourceManagerState);
  
  console.log(`🏁 Workflow completed: ${workflow.name} (${workflow.id})`);
  
  return { state: finalState, executionId };
};

export const getExecutionStatus = (
  state: WorkflowEngineState,
  executionId: string
): WorkflowExecution | null => {
  return state.activeExecutions.get(executionId) ?? null;
};

export const cancelWorkflow = async (
  state: WorkflowEngineState,
  executionId: string
): Promise<{ state: WorkflowEngineState; cancelled: boolean }> => {
  const execution = state.activeExecutions.get(executionId);
  if (!execution) {
    return { state, cancelled: false };
  }

  // Cancel all running steps
  for (const [stepId, stepExecution] of execution.steps) {
    if (stepExecution.status === 'running') {
      stepExecution.status = 'failed';
      stepExecution.endTime = Date.now();
    }
  }

  execution.status = 'cancelled';
  execution.endTime = Date.now();

  // Move to history
  const newExecutionHistory = [...state.executionHistory, execution];
  const newActiveExecutions = new Map(state.activeExecutions);
  newActiveExecutions.delete(executionId);

  const newState: WorkflowEngineState = {
    ...state,
    activeExecutions: newActiveExecutions,
    executionHistory: newExecutionHistory,
  };

  return { state: newState, cancelled: true };
};

export const getPerformanceMetrics = (
  state: WorkflowEngineState,
  executionId: string
): PerformanceMetrics | null => {
  const execution = state.activeExecutions.get(executionId);
  if (!execution) {
    return null;
  }

  const totalDuration = (execution.endTime || Date.now()) - execution.startTime;
  const completedSteps = Array.from(execution.steps.values()).filter(
    step => step.status === 'completed'
  );
  const failedSteps = Array.from(execution.steps.values()).filter(
    step => step.status === 'failed'
  );

  const parallelEfficiency = calculateParallelEfficiency(execution);
  const resourceUtilization = calculateResourceUtilization(execution);
  const costEfficiency = calculateCostEfficiency(execution);
  const errorRate = execution.steps.size > 0 ? failedSteps.length / execution.steps.size : 0;
  const throughput = completedSteps.length / (totalDuration / 1000); // steps per second

  return {
    executionId,
    totalDuration,
    parallelEfficiency,
    resourceUtilization,
    costEfficiency,
    errorRate,
    throughput,
  };
};

export const addEventListener = (
  state: WorkflowEngineState,
  event: string,
  callback: Function
): WorkflowEngineState => {
  const currentListeners = state.eventListeners.get(event) ?? [];
  const newListeners = new Map(state.eventListeners);
  newListeners.set(event, [...currentListeners, callback]);
  
  return {
    ...state,
    eventListeners: newListeners,
  };
};

// Helper functions
const executeWorkflowSteps = async (
  state: WorkflowEngineState,
  executionId: string,
  workflow: WorkflowDefinition,
  resourceManagerState: any
): Promise<WorkflowEngineState> => {
  const execution = state.activeExecutions.get(executionId);
  if (!execution) return state;

  const readySteps = getReadySteps(execution, workflow);
  const maxConcurrent = workflow.maxConcurrentSteps || 1;
  
  while (readySteps.length > 0 || hasRunningSteps(execution)) {
    // Start new steps up to max concurrent limit
    const runningCount = getRunningStepsCount(execution);
    const canStart = Math.max(0, maxConcurrent - runningCount);
    
    if (readySteps.length > 0 && canStart > 0) {
      console.log(`⚡ Starting ${Math.min(canStart, readySteps.length)} new steps (${runningCount} currently running)`);
    }
    
    for (let i = 0; i < Math.min(canStart, readySteps.length); i++) {
      const step = readySteps.shift()!;
      await executeStep(state, executionId, step, resourceManagerState);
    }

    // Wait a bit for steps to progress
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // Update ready steps
    readySteps.length = 0;
    readySteps.push(...getReadySteps(execution, workflow));
  }

  // Check final status
  const finalStatus = determineFinalStatus(execution);
  execution.status = finalStatus;
  execution.endTime = Date.now();

  // Move to history if completed
  if (finalStatus === 'completed' || finalStatus === 'failed') {
    const newExecutionHistory = [...state.executionHistory, execution];
    const newActiveExecutions = new Map(state.activeExecutions);
    newActiveExecutions.delete(executionId);
    
    return {
      ...state,
      executionHistory: newExecutionHistory,
      activeExecutions: newActiveExecutions,
    };
  }

  return state;
};

const executeStep = async (
  state: WorkflowEngineState,
  executionId: string,
  step: WorkflowStep,
  resourceManagerState: any
): Promise<void> => {
  const execution = state.activeExecutions.get(executionId);
  if (!execution) return;

  const stepExecution = execution.steps.get(step.id);
  if (!stepExecution) return;

  stepExecution.status = 'running';
  stepExecution.attempt++;
  stepExecution.startTime = Date.now();
  
  // Add progress logging
  console.log(`🔄 Starting step: ${step.id} (${step.name})`);
  
  // Allocate resources for this step
  if (step.resourceRequirements && step.resourceRequirements.length > 0) {
    console.log(`💾 Allocating resources for step ${step.id}: ${step.resourceRequirements.map(r => `${r.amount} ${r.type}`).join(', ')}`);
    
    // Simulate resource allocation (in a real system, this would call the Resource Manager)
    const mockAllocation: ResourceAllocation = {
      type: step.resourceRequirements[0].type,
      allocated: step.resourceRequirements[0].amount,
      used: step.resourceRequirements[0].amount,
      cost: step.resourceRequirements[0].amount * 0.1, // Mock cost
      instanceId: `${executionId}-${step.id}-${step.resourceRequirements[0].type}`,
    };
    stepExecution.resourceAllocation = mockAllocation;
  }
  
  stepExecution.logs.push({
    timestamp: Date.now(),
    level: 'info',
    message: `Starting step ${step.id}`,
    stepId: step.id,
  });

  try {
    // Simulate step execution
    const result = await simulateStepExecution(step);
    
    stepExecution.status = 'completed';
    stepExecution.endTime = Date.now();
    stepExecution.output = result;
    
    // Add completion logging
    const duration = ((stepExecution.endTime - stepExecution.startTime!) / 1000).toFixed(2);
    console.log(`✅ Step completed: ${step.id} (${step.name}) in ${duration}s`);
    
    // Release resources
    if (stepExecution.resourceAllocation) {
      console.log(`💾 Released resources: ${stepExecution.resourceAllocation.allocated} ${stepExecution.resourceAllocation.type}`);
    }
    
    stepExecution.logs.push({
      timestamp: Date.now(),
      level: 'info',
      message: `Step ${step.id} completed successfully`,
      stepId: step.id,
    });
  } catch (error) {
    stepExecution.status = 'failed';
    stepExecution.endTime = Date.now();
    stepExecution.error = {
      type: 'system_error',
      message: error instanceof Error ? error.message : 'Unknown error',
      stepId: step.id,
      timestamp: Date.now(),
      retryable: true,
    };
    stepExecution.logs.push({
      timestamp: Date.now(),
      level: 'error',
      message: `Step ${step.id} failed: ${stepExecution.error.message}`,
      stepId: step.id,
    });
  }
};

const getReadySteps = (
  execution: WorkflowExecution,
  workflow: WorkflowDefinition
): WorkflowStep[] => {
  return workflow.steps.filter(step => {
    const stepExecution = execution.steps.get(step.id);
    if (!stepExecution || stepExecution.status !== 'pending') {
      return false;
    }

    // Check dependencies
    for (const depId of step.dependsOn) {
      const depExecution = execution.steps.get(depId);
      if (!depExecution || depExecution.status !== 'completed') {
        return false;
      }
    }

    return true;
  });
};

const hasRunningSteps = (execution: WorkflowExecution): boolean => {
  return Array.from(execution.steps.values()).some(
    step => step.status === 'running'
  );
};

const getRunningStepsCount = (execution: WorkflowExecution): number => {
  return Array.from(execution.steps.values()).filter(
    step => step.status === 'running'
  ).length;
};

const determineFinalStatus = (execution: WorkflowExecution): WorkflowStatus => {
  const hasFailed = Array.from(execution.steps.values()).some(
    step => step.status === 'failed'
  );
  
  if (hasFailed) {
    return 'failed';
  }

  const allCompleted = Array.from(execution.steps.values()).every(
    step => step.status === 'completed'
  );

  return allCompleted ? 'completed' : 'running';
};

const simulateStepExecution = async (step: WorkflowStep): Promise<any> => {
  // Simulate execution time based on step configuration
  const executionTime = step.timeout * 1000; // Convert to milliseconds
  await new Promise(resolve => setTimeout(resolve, executionTime));
  
  // Simulate occasional failures
  if (Math.random() < 0.1) { // 10% failure rate
    throw new Error(`Simulated failure in step ${step.id}`);
  }
  
  return { result: `Output from ${step.id}`, timestamp: Date.now() };
};

const calculateParallelEfficiency = (execution: WorkflowExecution): number => {
  const totalDuration = (execution.endTime || Date.now()) - execution.startTime;
  const sequentialDuration = Array.from(execution.steps.values())
    .filter(step => step.status === 'completed')
    .reduce((sum, step) => sum + ((step.endTime || 0) - (step.startTime || 0)), 0);
  
  return sequentialDuration > 0 ? totalDuration / sequentialDuration : 1;
};

const calculateResourceUtilization = (execution: WorkflowExecution): number => {
  const totalSteps = execution.steps.size;
  const completedSteps = Array.from(execution.steps.values()).filter(
    step => step.status === 'completed'
  ).length;
  
  return totalSteps > 0 ? completedSteps / totalSteps : 0;
};

const calculateCostEfficiency = (execution: WorkflowExecution): number => {
  // This would be calculated based on actual resource costs
  // For now, return a placeholder value
  return 0.85;
};