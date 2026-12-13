import ApiError from "../utils/ApiError.js";

/**
 * Validates req.body (or specified target: 'query' | 'params') against a Zod schema.
 */
export const validate = (schema, target = "body") => {
  return (req, _res, next) => {
    const result = schema.safeParse(req[target]);
    if (!result.success) {
      const formattedErrors = result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      return next(
        new ApiError(
          400,
          formattedErrors[0]?.message || "Validation failed",
          formattedErrors
        )
      );
    }
    req[target] = result.data;
    next();
  };
};
