import { journalVouchers, journalLines } from '../../../db/schema/schema.js';
import { randomUUID } from 'crypto';
import { BaseError } from '../../../utils/baseError.js';
import { HTTP_STATUS } from '../../../utils/statusCodes.js';

export interface AccountingEntry {
  ledgerId: string;
  debit: number;
  credit: number;
  goldFine?: number;
  silverFine?: number;
  narration?: string;
}

export class PostingService {
  /**
   * Post a double-entry voucher atomically.
   * This should be called within a db.transaction block.
   */
  public async postVoucher(
    tx: any, 
    data: {
      date: string;
      narration: string;
      voucherTypeId: string;
      voucherNumber: string;
      referenceId?: string;
      referenceType?: string;
      billId?: string;
      billType?: string;
      entries: AccountingEntry[];
    }
  ) {
    const { date, narration, voucherTypeId, voucherNumber, referenceId, referenceType, billId, billType, entries } = data;

    // 1. Validate Balance
    let totalDebit = 0;
    let totalCredit = 0;

    for (const entry of entries) {
      totalDebit += entry.debit;
      totalCredit += entry.credit;
    }

    // Check currency balance (allow small floating point diff)
    if (Math.abs(totalDebit - totalCredit) > 0.01) {
      throw new BaseError(`Voucher unbalanced: Total Debit (${totalDebit.toFixed(2)}) !== Total Credit (${totalCredit.toFixed(2)})`, HTTP_STATUS.BAD_REQUEST);
    }

    const now = new Date().toISOString();
    const voucherId = randomUUID();

    // 2. Insert Journal Voucher
    const [voucher] = await tx
      .insert(journalVouchers)
      .values({
        id: voucherId,
        voucherTypeId,
        voucherNumber,
        date,
        narration,
        referenceId: referenceId || null,
        referenceType: referenceType || null,
        billId: billId || null,
        billType: billType || null,
        isCancelled: 0,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    // 3. Insert Journal Lines
    const lines = [];
    for (const entry of entries) {
      const [line] = await tx
        .insert(journalLines)
        .values({
          id: randomUUID(),
          voucherId,
          ledgerId: entry.ledgerId,
          debitAmount: entry.debit,
          creditAmount: entry.credit,
          narration: entry.narration || null,
          drGoldFine: entry.debit > 0 ? (entry.goldFine || 0) : 0,
          crGoldFine: entry.credit > 0 ? (entry.goldFine || 0) : 0,
          drSilverFine: entry.debit > 0 ? (entry.silverFine || 0) : 0,
          crSilverFine: entry.credit > 0 ? (entry.silverFine || 0) : 0,
        })
        .returning();
      lines.push(line);
    }

    return { voucher, lines };
  }
}

export const postingService = new PostingService();
