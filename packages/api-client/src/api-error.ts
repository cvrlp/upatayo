export class ApiError extends Error {
  override readonly name = "ApiError";

  constructor(
    readonly status: number,
    readonly title: string,
    readonly errors?: Record<string, string>,
    readonly detail?: string,
    options?: ErrorOptions,
  ) {
    super(title, options);
  }
}
