// ============================================================================
// ERROR HANDLER
// Centralized error handling with retry logic
// ============================================================================

import type { 
  WorkflowError, 
  ErrorType, 
  RetryPolicy,
  ErrorHandlerState,
  CircuitBreakerState
} from './types.js';

export const createErrorHandler = (): ErrorHandlerState => ({
  errorHistory: [],
  retryPolicies: new Map(),
  circuitBreakers: new Map(),
});

export const handleError = async (
  state: ErrorHandlerState,
  error: WorkflowError,
  context: Record<string, unknown>
): Promise<{ state: ErrorHandlerState; shouldRetry: boolean }> => {
  // Record the error
  const newState = recordError(state, error);
  
  // Check if we should retry
  const shouldRetry = shouldRetryError(newState, error, context.attemptCount as number || 0);
  
  // Update circuit breaker state
  const updatedState = updateCircuitBreaker(newState, error, context);
  
  return {
    state: updatedState,
    shouldRetry,
  };
};

export const shouldRetryError = (
  state: ErrorHandlerState,
  error: WorkflowError,
  attemptCount: number
): boolean => {
  // Don't retry if error is not retryable
  if (!error.retryable) {
    return false;
  }

  // Get retry policy for this error type
  const policy = state.retryPolicies.get(error.type) || getDefaultRetryPolicy();
  
  // Check if we've exceeded max attempts
  if (attemptCount >= policy.maxAttempts) {
    return false;
  }

  // Check circuit breaker state
  const circuitBreaker = getCircuitBreakerState(state, error.type);
  if (circuitBreaker?.isOpen) {
    return false;
  }

  return true;
};

export const getCircuitBreakerState = (
  state: ErrorHandlerState,
  identifier: string
): CircuitBreakerState | null => {
  return state.circuitBreakers.get(identifier) ?? null;
};

export const recordError = (
  state: ErrorHandlerState,
  error: WorkflowError
): ErrorHandlerState => {
  return {
    ...state,
    errorHistory: [...state.errorHistory, error],
  };
};

// Helper functions
const getDefaultRetryPolicy = (): RetryPolicy => ({
  maxAttempts: 3,
  backoffStrategy: 'exponential',
  baseDelay: 1000,
  maxDelay: 30000,
  retryableErrors: ['timeout', 'network_error', 'system_error'],
});

const updateCircuitBreaker = (
  state: ErrorHandlerState,
  error: WorkflowError,
  context: Record<string, unknown>
): ErrorHandlerState => {
  const identifier = error.type;
  const currentState = state.circuitBreakers.get(identifier) || {
    isOpen: false,
    failureCount: 0,
    lastFailureTime: 0,
    consecutiveFailures: 0,
  };

  const now = Date.now();
  let newState: CircuitBreakerState;

  if (error.retryable) {
    // Increment failure count
    newState = {
      ...currentState,
      failureCount: currentState.failureCount + 1,
      lastFailureTime: now,
      consecutiveFailures: currentState.consecutiveFailures + 1,
    };

    // Open circuit breaker if too many consecutive failures
    if (newState.consecutiveFailures >= 5) {
      newState = {
        ...newState,
        isOpen: true,
      };
    }
  } else {
    // Reset consecutive failures for non-retryable errors
    newState = {
      ...currentState,
      consecutiveFailures: 0,
    };
  }

  // Close circuit breaker after timeout (30 seconds)
  if (newState.isOpen && (now - newState.lastFailureTime) > 30000) {
    newState = {
      ...newState,
      isOpen: false,
      consecutiveFailures: 0,
    };
  }

  const newCircuitBreakers = new Map(state.circuitBreakers);
  newCircuitBreakers.set(identifier, newState);

  return {
    ...state,
    circuitBreakers: newCircuitBreakers,
  };
};

// Additional utility functions
export const addRetryPolicy = (
  state: ErrorHandlerState,
  errorType: ErrorType,
  policy: RetryPolicy
): ErrorHandlerState => {
  const newPolicies = new Map(state.retryPolicies);
  newPolicies.set(errorType, policy);
  
  return {
    ...state,
    retryPolicies: newPolicies,
  };
};

export const getErrorStatistics = (
  state: ErrorHandlerState
): Partial<Record<ErrorType, { count: number; lastOccurrence: number }>> => {
  const stats: Partial<Record<ErrorType, { count: number; lastOccurrence: number }>> = {};
  
  for (const error of state.errorHistory) {
    if (!stats[error.type]) {
      stats[error.type] = { count: 0, lastOccurrence: 0 };
    }
    
    stats[error.type]!.count++;
    stats[error.type]!.lastOccurrence = Math.max(
      stats[error.type]!.lastOccurrence,
      error.timestamp
    );
  }
  
  return stats;
};

export const clearErrorHistory = (
  state: ErrorHandlerState
): ErrorHandlerState => {
  return {
    ...state,
    errorHistory: [],
  };
};