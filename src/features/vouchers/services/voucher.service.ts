import { db } from '../../../db/index.js';
import { journalVouchers, journalLines, voucherTypes, ledgers, accountGroups } from '../../../db/schema/schema.js';
import { eq, and, gt, or, gte, lte, asc, inArray, isNull } from 'drizzle-orm';
import { sql } from 'drizzle-orm';
import { BaseError } from '../../../utils/baseError.js';
import { HTTP_STATUS } from '../../../utils/statusCodes.js';
import { logger } from '../../../utils/logger.js';
import { randomUUID } from 'crypto';

export class VoucherService {
  /**
   * Get a single voucher by ID with its lines
   */
  public async getVoucherById(id: string) {
    logger.debug({ voucherId: id }, "VoucherService.getVoucherById called");

    const voucherRows = await db
      .select()
      .from(journalVouchers)
      .where(eq(journalVouchers.id, id))
      .limit(1);

    const voucher = voucherRows[0];
    if (!voucher) {
      throw new BaseError(`Voucher with ID ${id} not found`, HTTP_STATUS.NOT_FOUND);
    }

    const lines = await db
      .select()
      .from(journalLines)
      .where(eq(journalLines.voucherId, id));

    return {
      ...voucher,
      lines,
    };
  }

  /**
   * Get all vouchers
   */
  public async getAllVouchers(limit: number = 100, offset: number = 0) {
    logger.debug({ limit, offset }, "VoucherService.getAllVouchers called");
    return await db
      .select()
      .from(journalVouchers)
      .limit(limit)
      .offset(offset);
  }

  /**
   * Get Receipts (Vouchers with type 'Receipt')
   */
  public async getReceipts() {
    logger.debug("VoucherService.getReceipts called");
    return await db
      .select({
        id: journalVouchers.id,
        voucherNumber: journalVouchers.voucherNumber,
        date: journalVouchers.date,
        narration: journalVouchers.narration,
        isCancelled: journalVouchers.isCancelled,
      })
      .from(journalVouchers)
      .innerJoin(voucherTypes, eq(journalVouchers.voucherTypeId, voucherTypes.id))
      .where(eq(voucherTypes.code, 'RECEIPT')); 
  }

  /**
   * Get Cashbook entries (Cash & Bank ledgers)
   */
  public async getCashbook(dateFrom?: string, dateTo?: string) {
    logger.debug({ dateFrom, dateTo }, "VoucherService.getCashbook called");

    // 1. Find Cash ledger by group id = 'ag-cash' and not deleted
    const cashLedger = await db
      .select({
        id: ledgers.id,
        openingBalance: ledgers.openingBalance,
        balanceType: ledgers.balanceType,
      })
      .from(ledgers)
      .where(and(eq(ledgers.groupId, 'ag-cash'), isNull(ledgers.deletedAt)))
      .limit(1);

    if (cashLedger.length === 0) {
      throw new BaseError("Cash ledger (group ag-cash) is missing from the database.", HTTP_STATUS.NOT_FOUND);
    }

    const { id: cashId, openingBalance, balanceType: balanceTypeStr } = cashLedger[0]!;

    // Seed running balance
    let running = balanceTypeStr === 'Dr' ? openingBalance : -openingBalance;

    // 2. Query journal lines for this Cash ledger
    const df = dateFrom || '1970-01-01';
    const dt = dateTo || '9999-12-31';

    const query = sql`
      SELECT jl.id AS jl_id, jv.id AS jv_id, jv.date AS jv_date, vt.code AS vt_code,
             jv.voucher_number AS jv_number, jv.narration AS jv_narration,
             jl.narration AS jl_narration,
             jv.reference_id AS jv_reference_id, jv.reference_type AS jv_reference_type,
             jl.debit_amount, jl.credit_amount
      FROM journal_lines jl
      INNER JOIN journal_vouchers jv ON jv.id = jl.voucher_id
      INNER JOIN voucher_types vt ON vt.id = jv.voucher_type_id
      WHERE jl.ledger_id = ${cashId}
        AND jv.is_cancelled = 0
        AND (jl.debit_amount > 0 OR jl.credit_amount > 0)
        AND jv.date >= ${df}
        AND jv.date <= ${dt}
      ORDER BY jv_date ASC, jv_number ASC
    `;

    const response = await db.execute(query);
    const rows = response.rows as any[];

    const entries = rows.map((r) => {
      running += r.debit_amount - r.credit_amount;
      const balanceType = running >= 0 ? "Dr" : "Cr";
      return {
        id: r.jl_id,
        voucherId: r.jv_id,
        date: r.jv_date,
        voucherType: r.vt_code,
        voucherNumber: r.jv_number,
        narration: r.jl_narration || r.jv_narration || "",
        debit: r.debit_amount,
        credit: r.credit_amount,
        balance: running,
        balanceType,
        drGoldFine: 0.0,
        crGoldFine: 0.0,
        goldBalance: 0.0,
        goldBalanceType: "Dr",
        drSilverFine: 0.0,
        crSilverFine: 0.0,
        silverBalance: 0.0,
        silverBalanceType: "Dr",
        referenceId: r.jv_reference_id,
        referenceType: r.jv_reference_type,
      };
    });

    return {
      cashLedgerId: cashId,
      openingBalance,
      balanceType: balanceTypeStr,
      entries,
    };
  }

  /**
   * Get Goldbook entries (Metal transactions for Gold)
   */
  public async getGoldbook(dateFrom?: string, dateTo?: string) {
    logger.debug({ dateFrom, dateTo }, "VoucherService.getGoldbook called");

    const df = dateFrom || '1970-01-01';
    const dt = dateTo || '9999-12-31';

    const query = sql`
      SELECT v.id, v.date, 'Purchase' AS source, v.voucher_number AS "billNo",
              i.item_name AS item,
              COALESCE(ig.name, 'Ungrouped') AS "itemGroup",
              CAST(i.gross_weight AS REAL) AS "grossWt",
              CAST(i.net_weight   AS REAL) AS "netWt",
              CAST(
                CASE
                  WHEN COALESCE(ig.fine_calc_type, 'NONE') = 'GOLD'
                  THEN i.net_weight * i.tunch / 100.0
                  ELSE 0.0
                END
              AS REAL) AS fine,
              CAST(i.item_total   AS REAL) AS amount,
              'in' AS "entryType"
       FROM purchase_voucher_items i
       JOIN purchase_vouchers v ON i.purchase_voucher_id = v.id
       LEFT JOIN item_masters m ON i.item_master_id = m.id
       LEFT JOIN item_groups ig ON m.group_id = ig.id
       WHERE v.status != 'cancelled'
         AND i.tunch > 0
         AND COALESCE(m.metal_type_id, CASE WHEN LOWER(i.item_name) LIKE '%silver%' OR LOWER(i.item_name) LIKE '%chandi%' THEN 'mt-silver' ELSE 'mt-gold' END) = 'mt-gold'
         AND v.date >= ${df} AND v.date <= ${dt}
       UNION ALL
       SELECT v.id, v.date, 'Sale' AS source, v.voucher_number AS "billNo",
              i.item_name AS item,
              COALESCE(ig.name, 'Ungrouped') AS "itemGroup",
              CAST(i.gross_weight AS REAL) AS "grossWt",
              CAST(i.net_weight   AS REAL) AS "netWt",
              CAST(
                CASE
                  WHEN COALESCE(ig.fine_calc_type, 'NONE') = 'GOLD'
                  THEN i.net_weight * i.tunch / 100.0
                  ELSE 0.0
                END
              AS REAL) AS fine,
              CAST(i.item_total   AS REAL) AS amount,
              'out' AS "entryType"
       FROM sales_invoice_items i
       JOIN sales_invoices v ON i.sales_invoice_id = v.id
       LEFT JOIN item_masters m ON i.item_master_id = m.id
       LEFT JOIN item_groups ig ON m.group_id = ig.id
       WHERE v.status != 'cancelled'
         AND i.tunch > 0
         AND COALESCE(m.metal_type_id, CASE WHEN LOWER(i.item_name) LIKE '%silver%' OR LOWER(i.item_name) LIKE '%chandi%' THEN 'mt-silver' ELSE 'mt-gold' END) = 'mt-gold'
         AND v.date >= ${df} AND v.date <= ${dt}
       UNION ALL
       SELECT v.id, v.date, 'Opening Stock' AS source,
              COALESCE(v.bill_no, '') AS "billNo",
              r.item_name AS item,
              COALESCE((
                SELECT ig.name
                FROM item_masters im
                LEFT JOIN item_groups ig ON im.group_id = ig.id
                WHERE (r.item_master_id IS NOT NULL AND im.id = r.item_master_id)
                   OR (r.item_master_id IS NULL AND LOWER(TRIM(im.name)) = LOWER(TRIM(r.item_name)))
                ORDER BY im.created_at ASC
                LIMIT 1
              ), 'Ungrouped') AS "itemGroup",
              CAST(r.gross_weight AS REAL) AS "grossWt",
              CAST(r.net_weight   AS REAL) AS "netWt",
              CAST(
                CASE
                  WHEN COALESCE((
                    SELECT ig.fine_calc_type
                    FROM item_masters im
                    LEFT JOIN item_groups ig ON im.group_id = ig.id
                    WHERE (r.item_master_id IS NOT NULL AND im.id = r.item_master_id)
                       OR (r.item_master_id IS NULL AND LOWER(TRIM(im.name)) = LOWER(TRIM(r.item_name)))
                    ORDER BY im.created_at ASC
                    LIMIT 1
                  ), 'NONE') = 'GOLD'
                  THEN r.gold_fine
                  ELSE 0.0
                END
              AS REAL) AS fine,
              CAST(r.total        AS REAL) AS amount,
              'in' AS "entryType"
       FROM opening_stock_rows r
       JOIN opening_stock_vouchers v ON r.voucher_id = v.id
       WHERE COALESCE((
                SELECT im.metal_type_id
                FROM item_masters im
                WHERE (r.item_master_id IS NOT NULL AND im.id = r.item_master_id)
                   OR (r.item_master_id IS NULL AND LOWER(TRIM(im.name)) = LOWER(TRIM(r.item_name)))
                ORDER BY im.created_at ASC
                LIMIT 1
              ), CASE WHEN LOWER(r.item_name) LIKE '%silver%' OR LOWER(r.item_name) LIKE '%chandi%' THEN 'mt-silver' ELSE 'mt-gold' END) = 'mt-gold'
         AND v.date >= ${df} AND v.date <= ${dt}
       UNION ALL
       SELECT v.id, v.date, 'Receipt' AS source, v.voucher_number AS "billNo",
              'Metal Transfer' AS item,
              'Metal Transaction' AS "itemGroup",
              COALESCE(CAST(v.gold_weight AS REAL), 0.0) AS "grossWt",
              COALESCE(CAST(v.gold_weight AS REAL), 0.0) AS "netWt",
              CAST(v.gold_fine AS REAL) AS fine,
              0.0 AS amount,
              'in' AS "entryType"
       FROM journal_vouchers v
       WHERE v.is_cancelled = 0
         AND v.gold_fine > 0
         AND v.reference_type = 'RECEIPT'
         AND v.date >= ${df} AND v.date <= ${dt}
       UNION ALL
       SELECT v.id, v.date, 'Payment' AS source, v.voucher_number AS "billNo",
              'Metal Transfer' AS item,
              'Metal Transaction' AS "itemGroup",
              COALESCE(CAST(v.gold_weight AS REAL), 0.0) AS "grossWt",
              COALESCE(CAST(v.gold_weight AS REAL), 0.0) AS "netWt",
              CAST(v.gold_fine AS REAL) AS fine,
              0.0 AS amount,
              'out' AS "entryType"
       FROM journal_vouchers v
       WHERE v.is_cancelled = 0
         AND v.gold_fine > 0
         AND v.reference_type = 'PAYMENT'
         AND v.date >= ${df} AND v.date <= ${dt}
       ORDER BY date ASC
    `;

    const response = await db.execute(query);
    return response.rows;
  }

  /**
   * Get Silverbook entries (Metal transactions for Silver)
   */
  public async getSilverbook(dateFrom?: string, dateTo?: string) {
    logger.debug({ dateFrom, dateTo }, "VoucherService.getSilverbook called");

    const df = dateFrom || '1970-01-01';
    const dt = dateTo || '9999-12-31';

    const query = sql`
      SELECT v.id, v.date, 'Purchase' AS source, v.voucher_number AS "billNo",
              i.item_name AS item,
              COALESCE(ig.name, 'Ungrouped') AS "itemGroup",
              CAST(i.gross_weight AS REAL) AS "grossWt",
              CAST(i.net_weight   AS REAL) AS "netWt",
              CAST(
                CASE
                  WHEN COALESCE(ig.fine_calc_type, 'NONE') = 'SILVER'
                  THEN i.net_weight * i.tunch / 100.0
                  ELSE 0.0
                END
              AS REAL) AS fine,
              CAST(i.item_total   AS REAL) AS amount,
              'in' AS "entryType"
       FROM purchase_voucher_items i
       JOIN purchase_vouchers v ON i.purchase_voucher_id = v.id
       LEFT JOIN item_masters m ON i.item_master_id = m.id
       LEFT JOIN item_groups ig ON m.group_id = ig.id
       WHERE v.status != 'cancelled'
         AND i.tunch > 0
         AND COALESCE(m.metal_type_id, CASE WHEN LOWER(i.item_name) LIKE '%silver%' OR LOWER(i.item_name) LIKE '%chandi%' THEN 'mt-silver' ELSE 'mt-gold' END) = 'mt-silver'
         AND v.date >= ${df} AND v.date <= ${dt}
       UNION ALL
       SELECT v.id, v.date, 'Sale' AS source, v.voucher_number AS "billNo",
              i.item_name AS item,
              COALESCE(ig.name, 'Ungrouped') AS "itemGroup",
              CAST(i.gross_weight AS REAL) AS "grossWt",
              CAST(i.net_weight   AS REAL) AS "netWt",
              CAST(
                CASE
                  WHEN COALESCE(ig.fine_calc_type, 'NONE') = 'SILVER'
                  THEN i.net_weight * i.tunch / 100.0
                  ELSE 0.0
                END
              AS REAL) AS fine,
              CAST(i.item_total   AS REAL) AS amount,
              'out' AS "entryType"
       FROM sales_invoice_items i
       JOIN sales_invoices v ON i.sales_invoice_id = v.id
       LEFT JOIN item_masters m ON i.item_master_id = m.id
       LEFT JOIN item_groups ig ON m.group_id = ig.id
       WHERE v.status != 'cancelled'
         AND i.tunch > 0
         AND COALESCE(m.metal_type_id, CASE WHEN LOWER(i.item_name) LIKE '%silver%' OR LOWER(i.item_name) LIKE '%chandi%' THEN 'mt-silver' ELSE 'mt-gold' END) = 'mt-silver'
         AND v.date >= ${df} AND v.date <= ${dt}
       UNION ALL
       SELECT v.id, v.date, 'Opening Stock' AS source,
              COALESCE(v.bill_no, '') AS "billNo",
              r.item_name AS item,
              COALESCE((
                SELECT ig.name
                FROM item_masters im
                LEFT JOIN item_groups ig ON im.group_id = ig.id
                WHERE (r.item_master_id IS NOT NULL AND im.id = r.item_master_id)
                   OR (r.item_master_id IS NULL AND LOWER(TRIM(im.name)) = LOWER(TRIM(r.item_name)))
                ORDER BY im.created_at ASC
                LIMIT 1
              ), 'Ungrouped') AS "itemGroup",
              CAST(r.gross_weight AS REAL) AS "grossWt",
              CAST(r.net_weight   AS REAL) AS "netWt",
              CAST(
                CASE
                  WHEN COALESCE((
                    SELECT ig.fine_calc_type
                    FROM item_masters im
                    LEFT JOIN item_groups ig ON im.group_id = ig.id
                    WHERE (r.item_master_id IS NOT NULL AND im.id = r.item_master_id)
                       OR (r.item_master_id IS NULL AND LOWER(TRIM(im.name)) = LOWER(TRIM(r.item_name)))
                    ORDER BY im.created_at ASC
                    LIMIT 1
                  ), 'NONE') = 'SILVER'
                  THEN r.sil_fine
                  ELSE 0.0
                END
              AS REAL) AS fine,
              CAST(r.total        AS REAL) AS amount,
              'in' AS "entryType"
       FROM opening_stock_rows r
       JOIN opening_stock_vouchers v ON r.voucher_id = v.id
       WHERE COALESCE((
                SELECT im.metal_type_id
                FROM item_masters im
                WHERE (r.item_master_id IS NOT NULL AND im.id = r.item_master_id)
                   OR (r.item_master_id IS NULL AND LOWER(TRIM(im.name)) = LOWER(TRIM(r.item_name)))
                ORDER BY im.created_at ASC
                LIMIT 1
              ), CASE WHEN LOWER(r.item_name) LIKE '%silver%' OR LOWER(r.item_name) LIKE '%chandi%' THEN 'mt-silver' ELSE 'mt-gold' END) = 'mt-silver'
         AND v.date >= ${df} AND v.date <= ${dt}
       UNION ALL
       SELECT v.id, v.date, 'Receipt' AS source, v.voucher_number AS "billNo",
              'Metal Transfer' AS item,
              'Metal Transaction' AS "itemGroup",
              COALESCE(CAST(v.silver_weight AS REAL), 0.0) AS "grossWt",
              COALESCE(CAST(v.silver_weight AS REAL), 0.0) AS "netWt",
              CAST(v.silver_fine AS REAL) AS fine,
              0.0 AS amount,
              'in' AS "entryType"
       FROM journal_vouchers v
       WHERE v.is_cancelled = 0
         AND v.silver_fine > 0
         AND v.reference_type = 'RECEIPT'
         AND v.date >= ${df} AND v.date <= ${dt}
       UNION ALL
       SELECT v.id, v.date, 'Payment' AS source, v.voucher_number AS "billNo",
              'Metal Transfer' AS item,
              'Metal Transaction' AS "itemGroup",
              COALESCE(CAST(v.silver_weight AS REAL), 0.0) AS "grossWt",
              COALESCE(CAST(v.silver_weight AS REAL), 0.0) AS "netWt",
              CAST(v.silver_fine AS REAL) AS fine,
              0.0 AS amount,
              'out' AS "entryType"
       FROM journal_vouchers v
       WHERE v.is_cancelled = 0
         AND v.silver_fine > 0
         AND v.reference_type = 'PAYMENT'
         AND v.date >= ${df} AND v.date <= ${dt}
       ORDER BY date ASC
    `;

    const response = await db.execute(query);
    return response.rows;
  }

  /**
   * Helper to fetch next voucher number and increment
   */
  private async getNextVoucherNumber(tx: any, typeCode: string) {
    const vtRows = await tx
      .select()
      .from(voucherTypes)
      .where(eq(voucherTypes.code, typeCode))
      .limit(1);

    const vt = vtRows[0];
    if (!vt) {
      throw new BaseError(`Voucher type ${typeCode} not found`, HTTP_STATUS.NOT_FOUND);
    }

    const next = vt.nextNumber;
    await tx
      .update(voucherTypes)
      .set({ nextNumber: next + 1 })
      .where(eq(voucherTypes.code, typeCode));

    const padded = String(next).padStart(4, '0');
    return {
      voucherNumber: `${vt.prefix}${padded}`,
      voucherTypeId: vt.id,
    };
  }

  /**
   * Create a Receipt voucher atomically
   */
  public async createReceiptVoucher(input: any, externalTx?: any) {
    logger.debug({ partyLedgerId: input.partyLedgerId }, "VoucherService.createReceiptVoucher called");
    const now = new Date().toISOString();
    const voucherId = randomUUID();

    const action = async (tx: any) => {
      // 1. Resolve Cash Ledger ID
      const cashLedger = await tx
        .select({ id: ledgers.id })
        .from(ledgers)
        .where(and(eq(ledgers.groupId, 'ag-cash'), isNull(ledgers.deletedAt)))
        .limit(1);

      if (cashLedger.length === 0) {
        throw new BaseError("Cash ledger (group ag-cash) not found. Ensure the Cash account is set up.", HTTP_STATUS.NOT_FOUND);
      }
      const cashId = cashLedger[0].id;

      // 2. Generate next voucher number
      const { voucherNumber, voucherTypeId } = await this.getNextVoucherNumber(tx, "RECEIPT");

      const narration = input.narration || "Receipt";

      // 3. Create Journal Voucher header
      const [voucher] = await tx
        .insert(journalVouchers)
        .values({
          id: voucherId,
          voucherTypeId,
          voucherNumber,
          date: input.date,
          narration,
          referenceId: input.partyLedgerId,
          referenceType: "RECEIPT",
          isCancelled: 0,
          createdAt: now,
          updatedAt: now,
          goldWeight: input.goldWeight ?? null,
          goldTunch: input.goldTunch ?? null,
          goldWastage: input.goldWastage ?? null,
          goldFine: input.goldFine ?? null,
          silverWeight: input.silverWeight ?? null,
          silverTunch: input.silverTunch ?? null,
          silverWastage: input.silverWastage ?? null,
          silverFine: input.silverFine ?? null,
          billId: input.billId ?? null,
          billType: input.billType ?? null,
        })
        .returning();

      // 4. Create Journal Lines
      const lines = [];

      // DR lines (splitting or single Cash line)
      if (input.splits && input.splits.length > 0) {
        for (let idx = 0; idx < input.splits.length; idx++) {
          const split = input.splits[idx];
          const lineGold = idx === 0 ? (input.goldFine ?? 0) : 0;
          const lineSilver = idx === 0 ? (input.silverFine ?? 0) : 0;

          const [drLine] = await tx
            .insert(journalLines)
            .values({
              id: randomUUID(),
              voucherId,
              ledgerId: split.ledgerId,
              debitAmount: split.amount,
              creditAmount: 0,
              narration: split.mode,
              drGoldFine: lineGold,
              crGoldFine: 0,
              drSilverFine: lineSilver,
              crSilverFine: 0,
            })
            .returning();
          lines.push(drLine);
        }
      } else {
        const [drLine] = await tx
          .insert(journalLines)
          .values({
            id: randomUUID(),
            voucherId,
            ledgerId: cashId,
            debitAmount: input.amount,
            creditAmount: 0,
            narration,
            drGoldFine: input.goldFine ?? 0,
            crGoldFine: 0,
            drSilverFine: input.silverFine ?? 0,
            crSilverFine: 0,
          })
          .returning();
        lines.push(drLine);
      }

      // CR Party line
      const [crLine] = await tx
        .insert(journalLines)
        .values({
          id: randomUUID(),
          voucherId,
          ledgerId: input.partyLedgerId,
          debitAmount: 0,
          creditAmount: input.amount,
          narration,
          drGoldFine: 0,
          crGoldFine: input.goldFine ?? 0,
          drSilverFine: 0,
          crSilverFine: input.silverFine ?? 0,
        })
        .returning();
      lines.push(crLine);

      return {
        ...voucher,
        lines,
      };
    };

    return externalTx ? await action(externalTx) : await db.transaction(action);
  }

  /**
   * Create a Payment voucher atomically
   */
  public async createPaymentVoucher(input: any, externalTx?: any) {
    logger.debug({ partyLedgerId: input.partyLedgerId }, "VoucherService.createPaymentVoucher called");
    const now = new Date().toISOString();
    const voucherId = randomUUID();

    const action = async (tx: any) => {
      // 1. Resolve Cash Ledger ID
      const cashLedger = await tx
        .select({ id: ledgers.id })
        .from(ledgers)
        .where(and(eq(ledgers.groupId, 'ag-cash'), isNull(ledgers.deletedAt)))
        .limit(1);

      if (cashLedger.length === 0) {
        throw new BaseError("Cash ledger (group ag-cash) not found. Ensure the Cash account is set up.", HTTP_STATUS.NOT_FOUND);
      }
      const cashId = cashLedger[0].id;

      // 2. Generate next voucher number
      const { voucherNumber, voucherTypeId } = await this.getNextVoucherNumber(tx, "PAYMENT");

      const narration = input.narration || "Payment";

      // 3. Create Journal Voucher header
      const [voucher] = await tx
        .insert(journalVouchers)
        .values({
          id: voucherId,
          voucherTypeId,
          voucherNumber,
          date: input.date,
          narration,
          referenceId: input.partyLedgerId,
          referenceType: "PAYMENT",
          isCancelled: 0,
          createdAt: now,
          updatedAt: now,
          goldWeight: input.goldWeight ?? null,
          goldTunch: input.goldTunch ?? null,
          goldWastage: input.goldWastage ?? null,
          goldFine: input.goldFine ?? null,
          silverWeight: input.silverWeight ?? null,
          silverTunch: input.silverTunch ?? null,
          silverWastage: input.silverWastage ?? null,
          silverFine: input.silverFine ?? null,
          billId: input.billId ?? null,
          billType: input.billType ?? null,
        })
        .returning();

      // 4. Create Journal Lines
      const lines = [];

      // DR Party line
      const [drLine] = await tx
        .insert(journalLines)
        .values({
          id: randomUUID(),
          voucherId,
          ledgerId: input.partyLedgerId,
          debitAmount: input.amount,
          creditAmount: 0,
          narration,
          drGoldFine: input.goldFine ?? 0,
          crGoldFine: 0,
          drSilverFine: input.silverFine ?? 0,
          crSilverFine: 0,
        })
        .returning();
      lines.push(drLine);

      // CR lines (splitting or single Cash line)
      if (input.splits && input.splits.length > 0) {
        for (let idx = 0; idx < input.splits.length; idx++) {
          const split = input.splits[idx];
          const lineGold = idx === 0 ? (input.goldFine ?? 0) : 0;
          const lineSilver = idx === 0 ? (input.silverFine ?? 0) : 0;

          const [crLine] = await tx
            .insert(journalLines)
            .values({
              id: randomUUID(),
              voucherId,
              ledgerId: split.ledgerId,
              debitAmount: 0,
              creditAmount: split.amount,
              narration: split.mode,
              drGoldFine: 0,
              crGoldFine: lineGold,
              drSilverFine: 0,
              crSilverFine: lineSilver,
            })
            .returning();
          lines.push(crLine);
        }
      } else {
        const [crLine] = await tx
          .insert(journalLines)
          .values({
            id: randomUUID(),
            voucherId,
            ledgerId: cashId,
            debitAmount: 0,
            creditAmount: input.amount,
            narration,
            drGoldFine: 0,
            crGoldFine: input.goldFine ?? 0,
            drSilverFine: 0,
            crSilverFine: input.silverFine ?? 0,
          })
          .returning();
        lines.push(crLine);
      }

      return {
        ...voucher,
        lines,
      };
    };

    return externalTx ? await action(externalTx) : await db.transaction(action);
  }

  /**
   * Cancel/delete a voucher by setting isCancelled = 1
   */
  public async cancelVoucher(id: string) {
    logger.debug({ voucherId: id }, "VoucherService.cancelVoucher called");
    const now = new Date().toISOString();

    const [existing] = await db
      .select()
      .from(journalVouchers)
      .where(eq(journalVouchers.id, id))
      .limit(1);

    if (!existing) {
      throw new BaseError(`Voucher with ID ${id} not found`, HTTP_STATUS.NOT_FOUND);
    }

    await db
      .update(journalVouchers)
      .set({
        isCancelled: 1,
        updatedAt: now,
      })
      .where(eq(journalVouchers.id, id));

    return { id, isCancelled: 1 };
  }
}

export const voucherService = new VoucherService();
