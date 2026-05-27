import { db } from './src/db/index.js';
import * as schema from './src/db/schema/schema.js';
import { getTableName, sql } from 'drizzle-orm';

async function checkData() {
  console.log('Checking database counts...');
  for (const key of Object.keys(schema)) {
    const table = (schema as any)[key];
    try {
      const tableName = getTableName(table);
      if (tableName) {
        const result = await db.execute(sql`SELECT COUNT(*) as count FROM ${sql.identifier(tableName)}`);
        console.log(`${tableName}: ${result.rows[0]!.count}`);
      }
    } catch (e) {}
  }
}

checkData().then(() => process.exit(0));
