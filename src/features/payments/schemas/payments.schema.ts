import { z } from 'zod';

export const getPaymentParamsSchema = z.object({
  params: z.object({
    id: z.string({
      message: 'Payment ID is required',
    }),
  }),
});

export const getPaymentsByInvoiceSchema = z.object({
  params: z.object({
    invoiceId: z.string({
      message: 'Invoice ID is required',
    }),
  }),
});
