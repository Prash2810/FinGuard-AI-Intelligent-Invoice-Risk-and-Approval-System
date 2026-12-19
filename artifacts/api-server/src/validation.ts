import { z } from "zod/v4";

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isValidCalendarDate(dateStr: string): boolean {
  if (!ISO_DATE_REGEX.test(dateStr)) return false;
  const [year, month, day] = dateStr.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export const vendorStatusSchema = z.enum([
  "verified",
  "new_vendor",
  "under_review",
  "watchlist",
]);

export const createInvoiceSchema = z
  .object({
    invoiceNumber: z
      .string()
      .trim()
      .min(3, "Invoice number must be at least 3 characters.")
      .max(64, "Invoice number must be 64 characters or fewer."),
    vendorName: z
      .string()
      .trim()
      .min(2, "Vendor name must be at least 2 characters.")
      .max(255, "Vendor name must be 255 characters or fewer."),
    amount: z.coerce
      .number({ error: "Invoice amount must be a valid number." })
      .finite("Invoice amount must be a finite number.")
      .positive("Invoice amount must be greater than $0.00.")
      .max(100_000_000, "Invoice amount cannot exceed $100,000,000."),
    poNumber: z
      .string()
      .trim()
      .max(64, "PO number must be 64 characters or fewer.")
      .optional()
      .transform((val) => (val && val.length > 0 ? val : null)),
    invoiceDate: z
      .string()
      .trim()
      .refine(
        isValidCalendarDate,
        "Invoice date must be a valid date in YYYY-MM-DD format."
      ),
    dueDate: z
      .string()
      .trim()
      .refine(
        isValidCalendarDate,
        "Due date must be a valid date in YYYY-MM-DD format."
      ),
    vendorStatus: vendorStatusSchema,
    department: z
      .string()
      .trim()
      .max(100)
      .optional()
      .transform((val) => (val && val.length > 0 ? val : "Accounts Payable")),
  })
  .superRefine((data, ctx) => {
    if (data.dueDate < data.invoiceDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["dueDate"],
        message: "Due date cannot be earlier than the invoice date.",
      });
    }
  });

export type CreateInvoiceInput = z.infer<typeof createInvoiceSchema>;
