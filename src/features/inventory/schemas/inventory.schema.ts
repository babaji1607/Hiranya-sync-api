import { z } from 'zod';

export const getTagParamsSchema = z.object({
  params: z.object({
    id: z.string({ message: 'Tag ID is required' }),
  }),
});
