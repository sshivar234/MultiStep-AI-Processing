// ============================================================================
// RESOURCE MANAGER
// Handle GPU allocation, cost tracking, and resource contention
// ============================================================================
export const createResourceManager = (initialCapacity, pricing) => {
    const availableResources = new Map();
    const allocatedResources = new Map();
    const resourcePricing = new Map();
    const resourceQueue = [];
    const totalCosts = new Map();
    // Initialize available resources
    Object.entries(initialCapacity).forEach(([type, amount]) => {
        availableResources.set(type, amount);
    });
    // Initialize pricing
    Object.entries(pricing).forEach(([type, price]) => {
        resourcePricing.set(type, price);
    });
    return {
        availableResources,
        allocatedResources,
        resourcePricing,
        resourceQueue,
        totalCosts,
    };
};
export const allocateResources = async (state, executionId, stepId, requirements) => {
    const newAvailableResources = new Map(state.availableResources);
    const newAllocatedResources = new Map(state.allocatedResources);
    const newTotalCosts = new Map(state.totalCosts);
    const allocations = [];
    let canAllocate = true;
    // Check if we can allocate all required resources
    for (const requirement of requirements) {
        const available = newAvailableResources.get(requirement.type) || 0;
        if (available < requirement.amount) {
            canAllocate = false;
            break;
        }
    }
    if (!canAllocate) {
        // Add to queue for later processing
        const newQueue = [...state.resourceQueue, {
                executionId,
                stepId,
                requirements,
                priority: 1,
                timeout: 30000,
                requestTime: Date.now(),
            }];
        return {
            state: {
                ...state,
                resourceQueue: newQueue,
            },
            allocations: [],
        };
    }
    // Allocate resources
    for (const requirement of requirements) {
        const available = newAvailableResources.get(requirement.type) || 0;
        const newAvailable = available - requirement.amount;
        newAvailableResources.set(requirement.type, newAvailable);
        const price = state.resourcePricing.get(requirement.type) || 0;
        const cost = price * requirement.amount;
        const allocation = {
            type: requirement.type,
            allocated: requirement.amount,
            used: 0,
            cost,
            instanceId: `${executionId}-${stepId}-${requirement.type}`,
        };
        allocations.push(allocation);
        // Update total costs
        const currentCost = newTotalCosts.get(executionId) || 0;
        newTotalCosts.set(executionId, currentCost + cost);
    }
    // Update allocated resources
    const currentAllocations = newAllocatedResources.get(executionId) || [];
    newAllocatedResources.set(executionId, [...currentAllocations, ...allocations]);
    return {
        state: {
            ...state,
            availableResources: newAvailableResources,
            allocatedResources: newAllocatedResources,
            totalCosts: newTotalCosts,
        },
        allocations,
    };
};
export const releaseResources = async (state, executionId, stepId) => {
    const newAvailableResources = new Map(state.availableResources);
    const newAllocatedResources = new Map(state.allocatedResources);
    const newTotalCosts = new Map(state.totalCosts);
    const currentAllocations = state.allocatedResources.get(executionId) || [];
    const stepAllocations = currentAllocations.filter(allocation => allocation.instanceId.includes(stepId));
    // Release resources back to available pool
    for (const allocation of stepAllocations) {
        const currentAvailable = newAvailableResources.get(allocation.type) || 0;
        newAvailableResources.set(allocation.type, currentAvailable + allocation.allocated);
    }
    // Remove step allocations
    const remainingAllocations = currentAllocations.filter(allocation => !allocation.instanceId.includes(stepId));
    if (remainingAllocations.length === 0) {
        newAllocatedResources.delete(executionId);
        newTotalCosts.delete(executionId);
    }
    else {
        newAllocatedResources.set(executionId, remainingAllocations);
    }
    return {
        ...state,
        availableResources: newAvailableResources,
        allocatedResources: newAllocatedResources,
        totalCosts: newTotalCosts,
    };
};
export const getResourceUtilization = (state) => {
    const utilization = new Map();
    for (const [type, available] of state.availableResources) {
        const totalAllocated = Array.from(state.allocatedResources.values())
            .flat()
            .filter(allocation => allocation.type === type)
            .reduce((sum, allocation) => sum + allocation.allocated, 0);
        const totalUsed = Array.from(state.allocatedResources.values())
            .flat()
            .filter(allocation => allocation.type === type)
            .reduce((sum, allocation) => sum + allocation.used, 0);
        const totalCost = Array.from(state.allocatedResources.values())
            .flat()
            .filter(allocation => allocation.type === type)
            .reduce((sum, allocation) => sum + allocation.cost, 0);
        const peakUsage = totalAllocated;
        const utilizationPercentage = totalAllocated > 0 ? (totalUsed / totalAllocated) * 100 : 0;
        utilization.set(type, {
            type,
            totalAllocated,
            totalUsed,
            totalCost,
            peakUsage,
            utilizationPercentage,
        });
    }
    return utilization;
};
export const estimateWorkflowCost = (state, requirements) => {
    let totalCost = 0;
    for (const requirement of requirements) {
        const price = state.resourcePricing.get(requirement.type) || 0;
        totalCost += price * requirement.amount;
    }
    return totalCost;
};
export const checkResourceAvailability = (state, requirements) => {
    for (const requirement of requirements) {
        const available = state.availableResources.get(requirement.type) || 0;
        if (available < requirement.amount) {
            return false;
        }
    }
    return true;
};
export const getCostOptimizationRecommendations = (state, executionId) => {
    const recommendations = [];
    const allocations = state.allocatedResources.get(executionId) || [];
    // Check for underutilized resources
    const underutilized = allocations.filter(allocation => allocation.used < allocation.allocated * 0.5);
    if (underutilized.length > 0) {
        recommendations.push({
            type: 'resource_consolidation',
            description: 'Consolidate underutilized resources to reduce costs',
            estimatedSavings: underutilized.reduce((sum, a) => sum + a.cost * 0.3, 0),
            implementation: 'Reduce allocated resources for underutilized instances',
            risk: 'low',
        });
    }
    // Check for expensive resource types
    const expensiveResources = allocations.filter(allocation => allocation.cost > 10);
    if (expensiveResources.length > 0) {
        recommendations.push({
            type: 'instance_type_change',
            description: 'Consider switching to more cost-effective resource types',
            estimatedSavings: expensiveResources.reduce((sum, a) => sum + a.cost * 0.2, 0),
            implementation: 'Evaluate alternative resource configurations',
            risk: 'medium',
        });
    }
    return recommendations;
};
//# sourceMappingURL=resource-manager.js.map