export type ProblemDetail = {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  code?: string;
  fields?: Record<string, string>;
};

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly fields?: Record<string, string>;

  constructor(message: string, status: number, problem?: ProblemDetail) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = problem?.code;
    this.fields = problem?.fields;
  }

  fieldError(field: string): string | undefined {
    return this.fields?.[field];
  }
}

export async function readProblem(response: Response): Promise<ProblemDetail> {
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("json")) {
    return { status: response.status, detail: `Lỗi ${response.status}` };
  }
  try {
    return (await response.json()) as ProblemDetail;
  } catch {
    return { status: response.status, detail: `Lỗi ${response.status}` };
  }
}
