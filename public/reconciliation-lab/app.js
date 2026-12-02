const examples = {
  mixed: {
    bank: [[1044, 4500], [1042, 7600], [1041, 12850], [1046, 6400, 'USD'], [1045, 5500], [1045, 5500], [1047, -2400]],
    ledger: [[1047, -2400], [1042, 7500], [1045, 5500], [1041, 12850], [1043, 3200], [1046, 6400, 'CAD']],
    start: 2,
  },
  duplicate: {
    bank: [[2102, 13280], [2101, 8900], [2101, 8900], [2103, 6800]],
    ledger: [[2103, 6800], [2102, 13280], [2101, 8900]],
    start: 0,
  },
  clean: {
    bank: [[3102, -2750], [3101, 11900], [3103, 4600, 'USD']],
    ledger: [[3103, 4600, 'USD'], [3102, -2750], [3101, 11900]],
    start: 0,
  },
};

const titles = {
  matched: 'Amounts match',
  mismatch: 'Amount mismatch',
  duplicate: 'Duplicate reference',
  missing_bank: 'Missing from bank',
  missing_ledger: 'Missing from ledger',
};
const rules = {
  duplicate: 'count on either side > 1 → review',
  missing_bank: 'bank record absent → review',
  missing_ledger: 'ledger record absent → review',
  mismatch: 'signed amounts differ → review',
  matched: 'unique pair + same signed amount → clear',
};
const element = (id) => document.getElementById(id);
const decimal = new Intl.NumberFormat('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const money = (currency, cents) => currency + ' ' + decimal.format(cents / 100);
const records = (tuples, source) => tuples.map(([id, cents, currency = 'CAD'], index) => ({
  id: source + '-' + index,
  reference: 'TX-' + id,
  currency,
  cents,
}));
let result;
let current = 0;
let timer = null;

function reason(step) {
  switch (step.status) {
    case 'matched':
      return 'One record per side. Reference, currency, and signed amount agree.';
    case 'mismatch': {
      const difference = step.bank[0].cents - step.ledger[0].cents;
      return 'The reference and currency agree. Bank minus ledger differs by ' + money(step.currency, difference) + '.';
    }
    case 'duplicate':
      return step.bank.length + ' bank and ' + step.ledger.length + ' ledger records share this key. Review the group before clearing any record.';
    case 'missing_bank':
      return 'The ledger has a record for this reference and currency. No bank record has the same key.';
    case 'missing_ledger':
      return 'The bank has a record for this reference and currency. No ledger record has the same key.';
  }
}

function renderRows(side, completed) {
  const statusByRow = new Map();
  completed.forEach((step, index) => {
    step[side].forEach((row) => statusByRow.set(row.id, { status: step.status, active: index + 1 === current }));
  });
  element(side + '-count').textContent = result[side].length + ' records';
  element(side).innerHTML = result[side].map((row) => {
    const state = statusByRow.get(row.id);
    const kind = !state ? 'pending' : state.status === 'matched' ? 'matched' : 'review';
    const label = { pending: 'Pending', matched: 'Matched', review: 'Review' }[kind];
    const classes = state?.active ? 'active-row ' + kind + '-row' : '';
    return '<tr class="' + classes + '"><td class="reference">' + row.reference + '</td>'
      + '<td class="amount">' + money(row.currency, row.cents) + '</td>'
      + '<td><span class="status ' + kind + '">' + label + '</span></td></tr>';
  }).join('');
}

function renderDecision(step) {
  element('rule-card').hidden = !step;
  element('active-rule').textContent = step ? rules[step.status] : '';
  if (!step) {
    element('decision').innerHTML = '<h3>Ready to reconcile</h3><p>Choose Next to inspect the first reference or Play to run through the batch.</p>';
    return;
  }
  const matched = step.status === 'matched';
  element('decision').innerHTML = '<div class="decision-ref">' + step.reference + ' · ' + step.currency + '</div>'
    + '<h3>' + titles[step.status] + '</h3>'
    + '<span class="status ' + (matched ? 'matched' : 'review') + '">' + (matched ? 'Matched' : 'Needs review') + '</span>'
    + '<p>' + reason(step) + '</p>';
}

function render() {
  const completed = result.trace.slice(0, current);
  const matched = completed.filter((step) => step.status === 'matched').length;
  const counter = current + ' / ' + result.trace.length;
  element('matched').textContent = matched;
  element('review').textContent = current - matched;
  element('processed').textContent = counter;
  element('decision-step').textContent = counter;
  element('timeline-label').textContent = counter;
  element('trace').max = result.trace.length;
  element('trace').value = current;
  element('trace').setAttribute('aria-valuetext', 'Step ' + current + ' of ' + result.trace.length);
  element('previous').disabled = current === 0;
  element('next').disabled = current === result.trace.length;
  element('play').textContent = timer ? 'Pause' : current === result.trace.length ? 'Replay' : 'Play';
  element('download').disabled = current === 0;
  element('empty-log').hidden = current !== 0;
  renderRows('bank', completed);
  renderRows('ledger', completed);
  renderDecision(completed.at(-1));
  element('log').innerHTML = completed.map((step, index) =>
    '<li><span>' + (index + 1) + '</span><strong>' + step.reference + ' · ' + step.currency
      + '</strong><span>' + titles[step.status] + '</span></li>').join('');
}

function stop() {
  if (timer !== null) clearInterval(timer);
  timer = null;
}

function seek(step) {
  stop();
  current = Math.max(0, Math.min(result.trace.length, step));
  render();
}

function load(startAtExample) {
  const sample = examples[element('scenario').value];
  result = reconcile(records(sample.bank, 'bank'), records(sample.ledger, 'ledger'));
  seek(startAtExample ? sample.start : 0);
}

function togglePlayback() {
  if (timer !== null) {
    stop();
  } else {
    if (current === result.trace.length) current = 0;
    timer = setInterval(() => {
      current++;
      if (current === result.trace.length) stop();
      render();
    }, 850);
  }
  render();
}

function downloadLog() {
  const header = ['step', 'reference', 'currency', 'result', 'bank_amounts_cents', 'ledger_amounts_cents'];
  const lines = result.trace.slice(0, current).map((step, index) => [
    index + 1,
    step.reference,
    step.currency,
    step.status,
    step.bank.map((row) => row.cents).join('|'),
    step.ledger.map((row) => row.cents).join('|'),
  ].join(','));
  const csv = [header.join(','), ...lines].join('\r\n') + '\r\n';
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'audit-' + element('scenario').value + '.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

element('scenario').addEventListener('change', () => load(false));
element('reset').addEventListener('click', () => seek(0));
element('previous').addEventListener('click', () => seek(current - 1));
element('next').addEventListener('click', () => seek(current + 1));
element('trace').addEventListener('input', (event) => seek(Number(event.target.value)));
element('play').addEventListener('click', togglePlayback);
element('download').addEventListener('click', downloadLog);
load(true);
