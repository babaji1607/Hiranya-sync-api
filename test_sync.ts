async function testSync() {
  const payload = {
    changes: [
      {
        id: 'test-sync-1',
        tableName: 'ledgers',
        recordId: 'test-ledger-id',
        operation: 'INSERT',
        payloadJson: JSON.stringify({
          id: 'test-ledger-id',
          name: 'Test Sync Ledger',
          groupId: 'ag-cash',
          openingBalance: 1000,
          balanceType: 'Dr',
          isSystem: 0,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }),
        createdAt: new Date().toISOString()
      }
    ]
  };

  try {
    const res = await fetch('http://localhost:3000/api/sync/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    console.log('Sync Response:', data);
  } catch (err: any) {
    console.error('Sync Error:', err.message);
  }
}

testSync();
