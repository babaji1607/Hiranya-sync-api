import { db } from '../../../db/index.js';
import { accountGroups, ledgers, partyDetails, journalVouchers, journalLines, voucherTypes } from '../../../db/schema/schema.js';
import { eq, and, isNull, or, gt, gte, lte, asc } from 'drizzle-orm';
import { BaseError } from '../../../utils/baseError.js';
import { HTTP_STATUS } from '../../../utils/statusCodes.js';
import { logger } from '../../../utils/logger.js';
import { randomUUID } from 'crypto';

export class AccountsService {
  /**
   * Get all account groups
   */
  public async getAllGroups() {
    logger.debug("AccountsService.getAllGroups called");
    return await db.select().from(accountGroups);
  }

  /**
   * Get all ledgers (without soft-deleted ones)
   */
  public async getAllLedgers() {
    logger.debug("AccountsService.getAllLedgers called");
    return await db
      .select()
      .from(ledgers)
      .where(isNull(ledgers.deletedAt));
  }

  /**
   * Get detailed ledger by ID, including party details
   */
  public async getLedgerById(id: string) {
    logger.debug({ ledgerId: id }, "AccountsService.getLedgerById called");

    const ledgerRows = await db
      .select()
      .from(ledgers)
      .where(and(eq(ledgers.id, id), isNull(ledgers.deletedAt)))
      .limit(1);

    const ledger = ledgerRows[0];
    if (!ledger) {
      throw new BaseError(`Ledger with ID ${id} not found`, HTTP_STATUS.NOT_FOUND);
    }

    const detailRows = await db
      .select()
      .from(partyDetails)
      .where(eq(partyDetails.ledgerId, id))
      .limit(1);

    return {
      ...ledger,
      details: detailRows[0] || null,
    };
  }

  /**
   * Get Account Ledger (Transaction History with Running Balance)
   */
  public async getAccountLedger(ledgerId: string, dateFrom?: string, dateTo?: string) {
    logger.debug({ ledgerId, dateFrom, dateTo }, "AccountsService.getAccountLedger called");

    // 1. Get opening balance and details
    const ledgerData = await db
      .select({
        openingBalance: ledgers.openingBalance,
        balanceType: ledgers.balanceType,
        openingGoldFine: partyDetails.openingGoldFine,
        openingGoldType: partyDetails.openingGoldType,
        openingSilverFine: partyDetails.openingSilverFine,
        openingSilverType: partyDetails.openingSilverType,
      })
      .from(ledgers)
      .leftJoin(partyDetails, eq(ledgers.id, partyDetails.ledgerId))
      .where(eq(ledgers.id, ledgerId))
      .limit(1);

    if (ledgerData.length === 0 || !ledgerData[0]) {
      throw new BaseError(`Ledger with ID ${ledgerId} not found`, HTTP_STATUS.NOT_FOUND);
    }

    const info = ledgerData[0]!;

    // Seed running balances
    let running: number = info.balanceType === "Dr" ? info.openingBalance : -info.openingBalance;
    let runningGold: number = (info.openingGoldType === "Dr" ? (info.openingGoldFine || 0) : -(info.openingGoldFine || 0)) || 0;
    let runningSilver: number = (info.openingSilverType === "Dr" ? (info.openingSilverFine || 0) : -(info.openingSilverFine || 0)) || 0;

    // 2. Query journal entries
    const conditions: any[] = [
      eq(journalLines.ledgerId, ledgerId),
      eq(journalVouchers.isCancelled, 0),
      or(
        gt(journalLines.debitAmount, 0),
        gt(journalLines.creditAmount, 0),
        gt(journalLines.drGoldFine, 0),
        gt(journalLines.crGoldFine, 0),
        gt(journalLines.drSilverFine, 0),
        gt(journalLines.crSilverFine, 0)
      )
    ];

    if (dateFrom) conditions.push(gte(journalVouchers.date, dateFrom));
    if (dateTo) conditions.push(lte(journalVouchers.date, dateTo));

    const rows = await db
      .select({
        jlId: journalLines.id,
        jvId: journalVouchers.id,
        date: journalVouchers.date,
        voucherType: voucherTypes.code,
        voucherNumber: journalVouchers.voucherNumber,
        narration: journalLines.narration,
        voucherNarration: journalVouchers.narration,
        referenceId: journalVouchers.referenceId,
        referenceType: journalVouchers.referenceType,
        debit: journalLines.debitAmount,
        credit: journalLines.creditAmount,
        drGoldFine: journalLines.drGoldFine,
        crGoldFine: journalLines.crGoldFine,
        drSilverFine: journalLines.drSilverFine,
        crSilverFine: journalLines.crSilverFine,
      })
      .from(journalLines)
      .innerJoin(journalVouchers, eq(journalLines.voucherId, journalVouchers.id))
      .innerJoin(voucherTypes, eq(journalVouchers.voucherTypeId, voucherTypes.id))
      .where(and(...conditions))
      .orderBy(asc(journalVouchers.date), asc(journalVouchers.voucherNumber));

    // 3. Build entries
    const entries = [];

    // Add Opening Balance row
    entries.push({
      id: "opening_balance",
      date: dateFrom || "",
      voucherType: "OP",
      narration: "Opening Balance",
      debit: info.balanceType === "Dr" ? info.openingBalance : 0,
      credit: info.balanceType === "Cr" ? info.openingBalance : 0,
      balance: running,
      balanceType: running >= 0 ? "Dr" : "Cr",
      goldBalance: runningGold,
      goldBalanceType: runningGold >= 0 ? "Dr" : "Cr",
      silverBalance: runningSilver,
      silverBalanceType: runningSilver >= 0 ? "Dr" : "Cr",
    });

    for (const r of rows) {
      running += r.debit - r.credit;
      runningGold += r.drGoldFine - r.crGoldFine;
      runningSilver += r.drSilverFine - r.crSilverFine;

      entries.push({
        ...r,
        narration: r.narration || r.voucherNarration || "",
        balance: running,
        balanceType: running >= 0 ? "Dr" : "Cr",
        goldBalance: runningGold,
        goldBalanceType: runningGold >= 0 ? "Dr" : "Cr",
        silverBalance: runningSilver,
        silverBalanceType: runningSilver >= 0 ? "Dr" : "Cr",
      });
    }

    return entries;
  }

  /**
   * Create a new ledger + party details atomically
   */
  public async createLedger(input: any) {
    logger.debug({ ledgerName: input.name }, "AccountsService.createLedger called");
    const now = new Date().toISOString();
    const ledgerId = randomUUID();
    const detailId = randomUUID();

    return await db.transaction(async (tx: any) => {
      // 1. Insert Ledger
      const [ledger] = await tx
        .insert(ledgers)
        .values({
          id: ledgerId,
          name: input.name,
          groupId: input.groupId,
          openingBalance: input.openingBalance ?? 0,
          balanceType: input.balanceType ?? 'Dr',
          phone: input.phone || null,
          email: input.email || null,
          gstNumber: input.gstNumber || null,
          panNumber: input.panNumber || null,
          address: input.address || null,
          isSystem: 0,
          createdAt: now,
          updatedAt: now,
        })
        .returning();

      // 2. Insert Party Details
      const [detail] = await tx
        .insert(partyDetails)
        .values({
          id: detailId,
          ledgerId: ledgerId,
          mobile: input.mobile || null,
          city: input.city || null,
          state: input.state || null,
          stateCode: input.stateCode || null,
          pin: input.pin || null,
          country: input.country || 'India',
          location: input.location || null,
          website: input.website || null,
          occupation: input.occupation || null,
          dob: input.dob || null,
          anniversaryDate: input.anniversaryDate || null,
          refRemark: input.refRemark || null,
          typeCode: input.typeCode || 'party',
          isECommerce: input.isECommerce ? 1 : 0,
          tdsType: input.tdsType || null,
          tdsRate: input.tdsRate ?? 0,
          tcsRate: input.tcsRate ?? 0,
          hmNo: input.hmNo || null,
          uidNumber: input.uidNumber || null,
          tanNumber: input.tanNumber || null,
          cstNumber: input.cstNumber || null,
          msme: input.msme ? 1 : 0,
          msmeCategory: input.msmeCategory || null,
          bankName: input.bankName || null,
          bankBranch: input.bankBranch || null,
          bankAccountNumber: input.bankAccountNumber || null,
          bankIfsc: input.bankIfsc || null,
          bankAccountType: input.bankAccountType || null,
          openingGoldFine: input.openingGoldFine ?? 0,
          openingGoldType: input.openingGoldType || 'Dr',
          openingSilverFine: input.openingSilverFine ?? 0,
          openingSilverType: input.openingSilverType || 'Dr',
          openingBalanceDate: input.openingBalanceDate || null,
          discountPercent: input.discountPercent ?? 0,
          comPath: input.comPath || null,
          filePath: input.filePath || null,
          createdAt: now,
          updatedAt: now,
        })
        .returning();

      return {
        ...ledger,
        details: detail || null,
      };
    });
  }

  /**
   * Update an existing ledger + party details atomically
   */
  public async updateLedger(id: string, input: any) {
    logger.debug({ ledgerId: id }, "AccountsService.updateLedger called");
    const now = new Date().toISOString();

    const [existingLedger] = await db
      .select()
      .from(ledgers)
      .where(and(eq(ledgers.id, id), isNull(ledgers.deletedAt)))
      .limit(1);

    if (!existingLedger) {
      throw new BaseError(`Ledger with ID ${id} not found`, HTTP_STATUS.NOT_FOUND);
    }

    return await db.transaction(async (tx: any) => {
      // 1. Update Ledger
      const [ledger] = await tx
        .update(ledgers)
        .set({
          name: input.name,
          groupId: input.groupId,
          openingBalance: input.openingBalance ?? 0,
          balanceType: input.balanceType ?? 'Dr',
          phone: input.phone || null,
          email: input.email || null,
          gstNumber: input.gstNumber || null,
          panNumber: input.panNumber || null,
          address: input.address || null,
          updatedAt: now,
        })
        .where(eq(ledgers.id, id))
        .returning();

      // 2. Fetch existing party_details or upsert
      const existingDetails = await tx
        .select()
        .from(partyDetails)
        .where(eq(partyDetails.ledgerId, id))
        .limit(1);

      let detail;
      const detailValues = {
        mobile: input.mobile || null,
        city: input.city || null,
        state: input.state || null,
        stateCode: input.stateCode || null,
        pin: input.pin || null,
        country: input.country || 'India',
        location: input.location || null,
        website: input.website || null,
        occupation: input.occupation || null,
        dob: input.dob || null,
        anniversaryDate: input.anniversaryDate || null,
        refRemark: input.refRemark || null,
        typeCode: input.typeCode || 'party',
        isECommerce: input.isECommerce ? 1 : 0,
        tdsType: input.tdsType || null,
        tdsRate: input.tdsRate ?? 0,
        tcsRate: input.tcsRate ?? 0,
        hmNo: input.hmNo || null,
        uidNumber: input.uidNumber || null,
        tanNumber: input.tanNumber || null,
        cstNumber: input.cstNumber || null,
        msme: input.msme ? 1 : 0,
        msmeCategory: input.msmeCategory || null,
        bankName: input.bankName || null,
        bankBranch: input.bankBranch || null,
        bankAccountNumber: input.bankAccountNumber || null,
        bankIfsc: input.bankIfsc || null,
        bankAccountType: input.bankAccountType || null,
        openingGoldFine: input.openingGoldFine ?? 0,
        openingGoldType: input.openingGoldType || 'Dr',
        openingSilverFine: input.openingSilverFine ?? 0,
        openingSilverType: input.openingSilverType || 'Dr',
        openingBalanceDate: input.openingBalanceDate || null,
        discountPercent: input.discountPercent ?? 0,
        comPath: input.comPath || null,
        filePath: input.filePath || null,
        updatedAt: now,
      };

      if (existingDetails.length > 0) {
        // Update
        [detail] = await tx
          .update(partyDetails)
          .set(detailValues)
          .where(eq(partyDetails.ledgerId, id))
          .returning();
      } else {
        // Insert new
        const detailId = randomUUID();
        [detail] = await tx
          .insert(partyDetails)
          .values({
            id: detailId,
            ledgerId: id,
            ...detailValues,
            createdAt: now,
          })
          .returning();
      }

      return {
        ...ledger,
        details: detail || null,
      };
    });
  }

  /**
   * Soft delete a ledger
   */
  public async softDeleteLedger(id: string) {
    logger.debug({ ledgerId: id }, "AccountsService.softDeleteLedger called");
    const now = new Date().toISOString();

    const [existingLedger] = await db
      .select()
      .from(ledgers)
      .where(and(eq(ledgers.id, id), isNull(ledgers.deletedAt)))
      .limit(1);

    if (!existingLedger) {
      throw new BaseError(`Ledger with ID ${id} not found`, HTTP_STATUS.NOT_FOUND);
    }

    if (existingLedger.isSystem === 1) {
      throw new BaseError("System ledgers (Cash, Gold, Silver, etc.) cannot be deleted.", HTTP_STATUS.BAD_REQUEST);
    }

    await db
      .update(ledgers)
      .set({ deletedAt: now, updatedAt: now })
      .where(eq(ledgers.id, id));

    return { id, deletedAt: now };
  }
}

export const accountsService = new AccountsService();

