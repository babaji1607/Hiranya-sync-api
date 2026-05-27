import { z } from 'zod';

export const syncPayloadSchema = z.object({
  body: z.object({
    changes: z.array(z.object({
      id: z.string(),
      tableName: z.string(),
      recordId: z.string(),
      operation: z.enum(['INSERT', 'UPDATE', 'DELETE']),
      payloadJson: z.string(),
      createdAt: z.string(),
    }))
  })
});

export const syncDownloadSchema = z.object({
  query: z.object({
    since: z.string().optional() // UTC timestamp
  })
});
