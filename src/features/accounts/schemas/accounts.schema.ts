import { z } from 'zod';

export const getLedgerParamsSchema = z.object({
  params: z.object({
    id: z.string({
      message: 'Ledger ID is required',
    }),
  }),
});

export const getAccountLedgerQuerySchema = z.object({
  query: z.object({
    dateFrom: z.string().optional(),
    dateTo: z.string().optional(),
  }),
});

export const createAccountSchema = z.object({
  body: z.object({
    // Ledger fields
    name: z.string({ message: 'Name is required' }),
    groupId: z.string({ message: 'Group ID is required' }),
    openingBalance: z.number().default(0),
    balanceType: z.enum(['Dr', 'Cr']).default('Dr'),
    phone: z.string().optional().nullable(),
    email: z.string().optional().nullable(),
    gstNumber: z.string().optional().nullable(),
    panNumber: z.string().optional().nullable(),
    address: z.string().optional().nullable(),

    // Detail fields
    mobile: z.string().optional().nullable(),
    city: z.string().optional().nullable(),
    state: z.string().optional().nullable(),
    stateCode: z.string().optional().nullable(),
    pin: z.string().optional().nullable(),
    country: z.string().optional().nullable(),
    location: z.string().optional().nullable(),
    website: z.string().optional().nullable(),
    occupation: z.string().optional().nullable(),
    dob: z.string().optional().nullable(),
    anniversaryDate: z.string().optional().nullable(),
    refRemark: z.string().optional().nullable(),
    typeCode: z.string().optional().nullable(),
    isECommerce: z.boolean().optional().nullable(),

    // Tax
    tdsType: z.string().optional().nullable(),
    tdsRate: z.number().optional().nullable(),
    tcsRate: z.number().optional().nullable(),
    hmNo: z.string().optional().nullable(),
    uidNumber: z.string().optional().nullable(),
    tanNumber: z.string().optional().nullable(),
    cstNumber: z.string().optional().nullable(),
    msme: z.boolean().optional().nullable(),
    msmeCategory: z.string().optional().nullable(),

    // Bank
    bankName: z.string().optional().nullable(),
    bankBranch: z.string().optional().nullable(),
    bankAccountNumber: z.string().optional().nullable(),
    bankIfsc: z.string().optional().nullable(),
    bankAccountType: z.string().optional().nullable(),

    // Opening metals
    openingGoldFine: z.number().optional().nullable(),
    openingGoldType: z.string().optional().nullable(),
    openingSilverFine: z.number().optional().nullable(),
    openingSilverType: z.string().optional().nullable(),
    openingBalanceDate: z.string().optional().nullable(),

    discountPercent: z.number().optional().nullable(),
    comPath: z.string().optional().nullable(),
    filePath: z.string().optional().nullable(),
  }),
});

