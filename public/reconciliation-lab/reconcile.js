function getKey(row) {
  return row.reference + '/' + row.currency;
}

function compareKeys(left, right) {
  if (left < right) return -1;
  if (left > right) return 1;
  return 0;
}

function sortedRows(rows) {
  return [...rows].sort((left, right) => compareKeys(getKey(left), getKey(right)));
}

function readGroup(rows, from, key) {
  let end = from;
  while (end < rows.length && getKey(rows[end]) === key) end++;
  return rows.slice(from, end);
}

function decide(bank, ledger) {
  if (bank.length > 1 || ledger.length > 1) return 'duplicate';
  if (!bank.length) return 'missing_bank';
  if (!ledger.length) return 'missing_ledger';
  if (bank[0].cents !== ledger[0].cents) return 'mismatch';
  return 'matched';
}

// One trace step per key across both inputs. Duplicate candidates stay in one group.
function reconcile(bankRows, ledgerRows) {
  const bank = sortedRows(bankRows);
  const ledger = sortedRows(ledgerRows);
  const trace = [];
  let bankIndex = 0;
  let ledgerIndex = 0;
  while (bankIndex < bank.length || ledgerIndex < ledger.length) {
    const bankKey = bankIndex < bank.length ? getKey(bank[bankIndex]) : null;
    const ledgerKey = ledgerIndex < ledger.length ? getKey(ledger[ledgerIndex]) : null;
    const key = bankKey === null || (ledgerKey !== null && ledgerKey < bankKey) ? ledgerKey : bankKey;
    const bankGroup = readGroup(bank, bankIndex, key);
    const ledgerGroup = readGroup(ledger, ledgerIndex, key);
    const row = bankGroup[0] ?? ledgerGroup[0];
    trace.push({
      reference: row.reference,
      currency: row.currency,
      bank: bankGroup,
      ledger: ledgerGroup,
      status: decide(bankGroup, ledgerGroup),
    });
    bankIndex += bankGroup.length;
    ledgerIndex += ledgerGroup.length;
  }
  return { bank, ledger, trace };
}

if (typeof module !== 'undefined') module.exports = { reconcile };
