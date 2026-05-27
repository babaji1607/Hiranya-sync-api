import { describe, it, expect, vi, beforeEach } from 'vitest';
import { accountsService } from '../services/accounts.service.js';

describe('AccountsService', () => {
  it('should be defined', () => {
    expect(accountsService).toBeDefined();
  });

  it('should have basic read methods', () => {
    expect(accountsService.getAllGroups).toBeDefined();
    expect(accountsService.getAllLedgers).toBeDefined();
    expect(accountsService.getLedgerById).toBeDefined();
    expect(accountsService.getAccountLedger).toBeDefined();
  });
});
