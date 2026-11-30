import { GraphQLError } from "graphql";

/**
 * Subflow-specific validation error thrown when a subflow is not found or
 * has invalid configuration.
 */
export class SubflowValidationError extends GraphQLError {
  constructor(id: number, message?: string) {
    super(
      message ?? `Subflow with id ${id} was not found.`,
      { extensions: { code: "NOT_FOUND" } },
    );
    this.name = "SubflowValidationError";
  }
}
