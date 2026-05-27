import { z } from 'zod';
import { salesInvoiceService } from '../services/sales_invoice.service.js';

/**
 * AI Tool Adapter
 * 
 * This defines how an LLM or AI Agent can call the same business logic.
 * It uses the same service as the HTTP endpoint.
 */

// We define a clear schema specifically for the AI tool input,
// or we could reuse parts of the HTTP schema.
export const readBillToolSchema = z.object({
  id: z.string().describe("The unique database ID of the sales invoice (bill) to retrieve")
});

export const readBillTool = {
  name: "read_bill",
  description: "Fetches the full details of a sales invoice (bill) including all its line items. Use this to lookup a specific bill by its ID.",
  schema: readBillToolSchema,
  execute: async (args: z.infer<typeof readBillToolSchema>) => {
    try {
      // Call the EXACT SAME core logic as the HTTP Controller
      const invoice = await salesInvoiceService.getInvoiceById(args.id);
      
      // AI tools typically return strings (JSON)
      return JSON.stringify({
        success: true,
        data: invoice
      });
    } catch (error: any) {
      return JSON.stringify({ 
        success: false, 
        error: error.message 
      });
    }
  }
};
