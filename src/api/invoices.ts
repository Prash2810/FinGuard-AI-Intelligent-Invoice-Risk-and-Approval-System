import type {
  AiExplanationResponse,
  ApprovalStatus,
  Invoice,
  InvoiceFormErrors,
  InvoiceFormValues,
  OverviewResponse,
  PurchaseOrder,
  RiskLevel,
} from "@/types/invoice";

export class ApiRequestError extends Error {
  status: number;
  code?: string;
  fieldErrors?: InvoiceFormErrors;

  constructor(
    message: string,
    status: number,
    fieldErrors?: InvoiceFormErrors,
    code?: string
  ) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.fieldErrors = fieldErrors;
    this.code = code;
  }
}

async function parseJsonResponse<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiRequestError(
      data.error || `Request failed with status ${response.status}`,
      response.status,
      data.fieldErrors,
      typeof data.code === "string" ? data.code : undefined
    );
  }
  return data as T;
}

export async function fetchOverview(): Promise<OverviewResponse> {
  const response = await fetch("/api/overview");
  return parseJsonResponse<OverviewResponse>(response);
}

export interface ListInvoicesParams {
  search?: string;
  riskLevel?: RiskLevel | "all";
  status?: ApprovalStatus | "all";
  sortBy?: "createdAt" | "dueDate" | "amount" | "riskScore";
  sortDir?: "asc" | "desc";
}

export async function fetchInvoices(
  params: ListInvoicesParams = {}
): Promise<{ invoices: Invoice[]; total: number }> {
  const query = new URLSearchParams();
  if (params.search?.trim()) query.set("search", params.search.trim());
  if (params.riskLevel && params.riskLevel !== "all") {
    query.set("riskLevel", params.riskLevel);
  }
  if (params.status && params.status !== "all") {
    query.set("status", params.status);
  }
  if (params.sortBy) query.set("sortBy", params.sortBy);
  if (params.sortDir) query.set("sortDir", params.sortDir);

  const qs = query.toString();
  const response = await fetch(`/api/invoices${qs ? `?${qs}` : ""}`);
  return parseJsonResponse<{ invoices: Invoice[]; total: number }>(response);
}

export async function fetchInvoiceDetail(
  id: number
): Promise<{ invoice: Invoice; purchaseOrder: PurchaseOrder | null }> {
  const response = await fetch(`/api/invoices/${id}`);
  return parseJsonResponse<{
    invoice: Invoice;
    purchaseOrder: PurchaseOrder | null;
  }>(response);
}

export async function fetchPurchaseOrders(): Promise<{
  purchaseOrders: PurchaseOrder[];
}> {
  const response = await fetch("/api/purchase-orders");
  return parseJsonResponse<{ purchaseOrders: PurchaseOrder[] }>(response);
}

export async function submitInvoice(
  values: InvoiceFormValues
): Promise<{ invoice: Invoice; purchaseOrder: PurchaseOrder | null }> {
  const response = await fetch("/api/invoices", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      invoiceNumber: values.invoiceNumber.trim(),
      vendorName: values.vendorName.trim(),
      amount: Number(values.amount),
      poNumber: values.poNumber.trim() || undefined,
      invoiceDate: values.invoiceDate,
      dueDate: values.dueDate,
      vendorStatus: values.vendorStatus,
    }),
  });
  return parseJsonResponse<{
    invoice: Invoice;
    purchaseOrder: PurchaseOrder | null;
  }>(response);
}

export async function requestInvoiceExplanation(
  id: number,
  options: { regenerate?: boolean } = {}
): Promise<AiExplanationResponse> {
  const response = await fetch(`/api/invoices/${id}/explain`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ regenerate: Boolean(options.regenerate) }),
  });
  return parseJsonResponse<AiExplanationResponse>(response);
}
