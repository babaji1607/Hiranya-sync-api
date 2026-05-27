import { getTableColumns } from 'drizzle-orm';
import { itemGroups } from './src/db/schema/schema.js';

const cols = getTableColumns(itemGroups);
console.log('Columns:', Object.keys(cols));
for (const [key, col] of Object.entries(cols)) {
    console.log(`${key}: name=${(col as any).name}, dataType=${(col as any).dataType}`);
}
