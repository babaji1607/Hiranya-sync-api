import { z } from 'zod';

export const getVoucherParamsSchema = z.object({
  params: z.object({
    id: z.string({
      message: 'Voucher ID is required',
    }),
  }),
});

export const getBookQuerySchema = z.object({
  query: z.object({
    dateFrom: z.string().optional(),
    dateTo: z.string().optional(),
  }),
});

export const createVoucherSchema = z.object({
  body: z.object({
    date: z.string({ message: 'Date is required' }),
    partyLedgerId: z.string({ message: 'Party Ledger ID is required' }),
    amount: z.number({ message: 'Amount is required' }),
    narration: z.string().optional().nullable(),
    paymentMode: z.string().optional().nullable(),
    goldWeight: z.number().optional().nullable(),
    goldTunch: z.number().optional().nullable(),
    goldWastage: z.number().optional().nullable(),
    goldFine: z.number().optional().nullable(),
    silverWeight: z.number().optional().nullable(),
    silverTunch: z.number().optional().nullable(),
    silverWastage: z.number().optional().nullable(),
    silverFine: z.number().optional().nullable(),
    billId: z.string().optional().nullable(),
    billType: z.string().optional().nullable(),
    splits: z.array(z.object({
      ledgerId: z.string(),
      amount: z.number(),
      mode: z.string(),
    })).optional().nullable(),
  }),
});

