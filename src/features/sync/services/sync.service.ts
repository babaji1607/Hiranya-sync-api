import { db } from '../../../db/index.js';
import * as schema from '../../../db/schema/schema.js';
import { getTableColumns } from 'drizzle-orm';

interface SyncChange {
  id: string;
  tableName: string;
  recordId: string;
  operation: 'INSERT' | 'UPDATE' | 'DELETE';
  payloadJson: string;
  createdAt: string;
}

export class SyncService {
  /**
   * PUSH: Apply a batch of changes from the client to the server within a single transaction.
   */
  public async applyBatch(changes: SyncChange[]): Promise<void> {
    await db.transaction(async (tx: any) => {
      // Create a map to cache tables mapping based on name
      const tablesMap: Record<string, any> = {};
      for (const key of Object.keys(schema)) {
        const tableCandidate = (schema as any)[key];
        // Weak check if it's a Drizzle table
        if (tableCandidate && tableCandidate._ && tableCandidate._.name) {
          tablesMap[tableCandidate._.name] = tableCandidate;
        }
      }

      for (const change of changes) {
        const targetTable = tablesMap[change.tableName];
        
        if (!targetTable) {
           console.warn(`Table ${change.tableName} not found in schema. Skipping.`);
           continue;
        }

        try {
          const payload = JSON.parse(change.payloadJson);

          if (change.operation === 'DELETE') {
             // For soft deletes you might just do an update "deleted_at", 
             // but if they really hard delete, we would do:
             // await tx.delete(targetTable).where(eq(targetTable.id, change.recordId));
             // However SQLite app uses soft deletes usually in this case.
             // We'll trust the payload to handle soft delete via UPDATE operation.
             continue;
          }

          // INSERT or UPDATE
          // Because desktop uses uuid+createdAt+updatedAt, we UPSERT and do Last Write Wins.
          
          const rawCols = getTableColumns(targetTable);
          const updateSet: Record<string, any> = {};
          
          for (const colName of Object.keys(rawCols)) {
              // we only want to update fields that are actually in the payload
              const dbFieldName = rawCols[colName].name; // the snake_case name or exactly how it's stored
              
              // We need to map the camelCase payload property to the column. 
              // Drizzle usually expects camelCase keys for insert/update sets based on schema definition
              if (payload[colName] !== undefined) {
                 updateSet[colName] = payload[colName];
                 // If the table uses literal db fields, you would map them. Drizzle handles this through the schema key mapping.
              } else if (payload[dbFieldName] !== undefined) { 
                 updateSet[colName] = payload[dbFieldName];
              }
          }

          if (Object.keys(updateSet).length === 0) continue;

          // For the ON CONFLICT DO UPDATE we need a 'where' condition testing if incoming updated_at > current updated_at.
          // Fallback if no updated_at: always overwrite (though not ideal)
          
          let conflictCondition = undefined;
          if (rawCols['updatedAt']) {
              const { sql } = await import('drizzle-orm');
              // ONLY update if incoming is newer.
              conflictCondition = sql`excluded.updated_at > ${targetTable.updatedAt}`;
          }

          await tx.insert(targetTable)
            .values(updateSet)
            .onConflictDoUpdate({
              target: rawCols['id'], // Assuming 'id' is always the primary key
              set: updateSet,
              setWhere: conflictCondition
            });

        } catch (err: any) {
          console.error(`Failed applying change ${change.id} on table ${change.tableName}:`, err);
          throw new Error(`Transaction failed: ${err.message}`); 
          // transaction will rollback
        }
      }
    });
  }

  /**
   * PULL: Fetch all changes on server since timestamp
   */
  public async getChangesSince(sinceTimestamp: string) {
    const changes: Record<string, any[]> = {};
    const serverTimestamp = new Date().toISOString(); 

    // We must query every table that has an `updatedAt` for records > sinceTimestamp
    
    // Create a map to cache tables mapping based on name
    for (const key of Object.keys(schema)) {
      const tableCandidate = (schema as any)[key];
      if (tableCandidate && tableCandidate._ && tableCandidate._.name) {
        
        const rawCols = getTableColumns(tableCandidate);
        
        if (rawCols['updatedAt']) {
           const { gt } = await import('drizzle-orm');
           const records = await db.select().from(tableCandidate).where(
              gt(tableCandidate.updatedAt, sinceTimestamp)
           );
           if (records.length > 0) {
             changes[tableCandidate._.name] = records;
           }
        } else if (rawCols['createdAt']) {
           // For tables that don't have updatedAt, use createdAt just in case it's append-only
           const { gt } = await import('drizzle-orm');
           const records = await db.select().from(tableCandidate).where(
              gt(tableCandidate.createdAt, sinceTimestamp)
           );
           if (records.length > 0) {
             changes[tableCandidate._.name] = records;
           }
        }
      }
    }

    return { serverTimestamp, changes };
  }
}
