import { z } from 'zod';

// Shared Schema: Used by both HTTP endpoints and AI tools for validation
export const getSalesInvoiceParamsSchema = z.object({
  params: z.object({
    id: z.string({
      message: 'Invoice ID is required',
    }).min(1, 'Invoice ID cannot be empty'),
  }),
});

// Example for creating an invoice
export const createSalesInvoiceSchema = z.object({
  body: z.object({
    customerId: z.string(),
    voucherNumber: z.string(),
    date: z.string(),
    // ... other invoice fields ...
    items: z.array(z.object({
      itemMasterId: z.string(),
      pieces: z.number(),
      // ... other item fields ...
    })).optional()
  })
});
