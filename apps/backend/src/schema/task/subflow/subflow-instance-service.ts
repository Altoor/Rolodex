/**
 * Public subflow-instance surface.
 *
 * The 738-line implementation was split into cohesive modules under
 * `./subflow-instances` (definition parsing, creation, reconciliation,
 * boundary cleanup, lifecycle, and forking). This barrel keeps the existing
 * `./subflow-instance-service` import path stable.
 */
export * from "./subflow-instances";
