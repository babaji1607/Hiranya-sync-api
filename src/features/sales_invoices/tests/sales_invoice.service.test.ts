import { describe, it, expect, vi, beforeEach } from 'vitest';
import { salesInvoiceService } from '../services/sales_invoice.service.js';

describe('SalesInvoiceService', () => {
  it('should be defined', () => {
    expect(salesInvoiceService).toBeDefined();
  });

  it('should have read methods', () => {
    expect(salesInvoiceService.getInvoiceById).toBeDefined();
    expect(salesInvoiceService.getAllInvoices).toBeDefined();
  });
});
