import { db } from '../../../db/index.js';
import { purchaseVoucherItems, openingStockRows } from '../../../db/schema/schema.js';
import { eq, sql } from 'drizzle-orm';
import { BaseError } from '../../../utils/baseError.js';
import { HTTP_STATUS } from '../../../utils/statusCodes.js';
import { logger } from '../../../utils/logger.js';

export class InventoryService {
  /**
   * Get all available stock items (not sold)
   * Combined from Purchase Vouchers and Opening Stock.
   */
  public async getAvailableStock() {
    logger.debug("InventoryService.getAvailableStock called");

    const purchaseItems = await db
      .select({
        id: purchaseVoucherItems.id,
        itemName: purchaseVoucherItems.itemName,
        grossWeight: purchaseVoucherItems.grossWeight,
        netWeight: purchaseVoucherItems.netWeight,
        pieces: purchaseVoucherItems.pieces,
        tunch: purchaseVoucherItems.tunch,
        wastage: purchaseVoucherItems.wastage,
        source: sql`'PURCHASE'`.as('source'),
      })
      .from(purchaseVoucherItems)
      .where(eq(purchaseVoucherItems.isSold, false));

    const openingItems = await db
      .select({
        id: openingStockRows.id,
        itemName: openingStockRows.itemName,
        grossWeight: openingStockRows.grossWeight,
        netWeight: openingStockRows.netWeight,
        pieces: openingStockRows.pieces,
        tunch: openingStockRows.tunch,
        wastage: openingStockRows.wastage,
        source: sql`'OPENING'`.as('source'),
      })
      .from(openingStockRows)
      .where(eq(openingStockRows.isSold, false));

    return [...purchaseItems, ...openingItems];
  }

  /**
   * Grouped view of stock (Gold/Silver weight vs. Jewelry pieces)
   */
  public async getItemsSummary() {
    logger.debug("InventoryService.getItemsSummary called");

    const query = sql`
      WITH all_stock AS (
        SELECT i.gross_weight, i.net_weight, i.pieces, 
               COALESCE(m.metal_type_id, CASE WHEN LOWER(i.item_name) LIKE '%silver%' OR LOWER(i.item_name) LIKE '%chandi%' THEN 'mt-silver' ELSE 'mt-gold' END) as metal_type_id
        FROM purchase_voucher_items i
        LEFT JOIN item_masters m ON i.item_master_id = m.id
        WHERE i.is_sold = false
        UNION ALL
        SELECT r.gross_weight, r.net_weight, r.pieces, 
               COALESCE(m.metal_type_id, CASE WHEN LOWER(r.item_name) LIKE '%silver%' OR LOWER(r.item_name) LIKE '%chandi%' THEN 'mt-silver' ELSE 'mt-gold' END) as metal_type_id
        FROM opening_stock_rows r
        LEFT JOIN item_masters m ON r.item_master_id = m.id
        WHERE r.is_sold = false
      )
      SELECT 
        metal_type_id as "metalType",
        CAST(SUM(gross_weight) AS REAL) as "totalGrossWeight",
        CAST(SUM(net_weight) AS REAL) as "totalNetWeight",
        CAST(SUM(pieces) AS INTEGER) as "totalPieces"
      FROM all_stock
      GROUP BY metal_type_id
    `;

    const result = await db.execute(query);
    return result.rows;
  }

  /**
   * Get details of a specific tagged piece by ID
   */
  public async getTagDetails(id: string) {
    logger.debug({ tagId: id }, "InventoryService.getTagDetails called");

    const rows = await db
      .select()
      .from(purchaseVoucherItems)
      .where(eq(purchaseVoucherItems.id, id))
      .limit(1);

    if (rows.length === 0) {
      const openingRows = await db
        .select()
        .from(openingStockRows)
        .where(eq(openingStockRows.id, id))
        .limit(1);
      
      if (openingRows.length === 0) {
        throw new BaseError(`Stock item with ID ${id} not found`, HTTP_STATUS.NOT_FOUND);
      }
      return openingRows[0];
    }

    return rows[0];
  }
}

export const inventoryService = new InventoryService();
