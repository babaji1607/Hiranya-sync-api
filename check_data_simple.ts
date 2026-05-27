import { db } from './src/db/index.js';
import { sql } from 'drizzle-orm';

async function checkData() {
  console.log('Checking sales_invoices count...');
  try {
    const result = await db.execute(sql`SELECT COUNT(*) as count FROM sales_invoices`);
    console.log('sales_invoices count:', result.rows[0]!.count);
  } catch (err: any) {
    console.error('Error checking sales_invoices:', err.message);
  }

  console.log('Checking journal_vouchers count...');
  try {
    const result = await db.execute(sql`SELECT COUNT(*) as count FROM journal_vouchers`);
    console.log('journal_vouchers count:', result.rows[0]!.count);
  } catch (err: any) {
    console.error('Error checking journal_vouchers:', err.message);
  }
}

checkData().then(() => process.exit(0));
