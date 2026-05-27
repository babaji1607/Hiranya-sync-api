import { describe, it, expect, vi, beforeEach } from 'vitest';
import { voucherService } from '../services/voucher.service.js';

describe('VoucherService', () => {
  it('should be defined', () => {
    expect(voucherService).toBeDefined();
  });

  it('should have book-specific read methods', () => {
    expect(voucherService.getCashbook).toBeDefined();
    expect(voucherService.getGoldbook).toBeDefined();
    expect(voucherService.getSilverbook).toBeDefined();
    expect(voucherService.getReceipts).toBeDefined();
  });
});
