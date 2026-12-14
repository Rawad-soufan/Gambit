export class HttpError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export function validated(schema, input) {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  const fields = {};
  for (const { path, message } of result.error.issues) {
    const field = path[0] ?? "body";
    if (!Object.hasOwn(fields, field)) fields[field] = message;
  }
  throw new HttpError(400, "INVALID_INPUT", "Check the information you entered.", fields);
}

export function errorResponse(error, request, response, next) {
  if (response.headersSent) return next(error);
  if (error instanceof HttpError) {
    const { status, code, message, fields } = error;
    return response.status(status).json({ error: { code, message, fields } });
  }
  if (error.type === "entity.parse.failed") {
    return response.status(400).json({ error: { code: "INVALID_JSON", message: "Send a valid JSON body." } });
  }
  if (error.type === "entity.too.large") {
    return response.status(413).json({ error: { code: "BODY_TOO_LARGE", message: "The request body is too large." } });
  }
  // Never log bodies, credentials, or database error messages.
  console.error("Unexpected API error:", error.name, error.code ?? "unknown");
  return response.status(500).json({ error: { code: "SERVER_ERROR", message: "The API could not complete the request. Try again." } });
}
