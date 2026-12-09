// Copyright (c) 2026, The CAMO Project. BSD-3-Clause, see LICENSE.
// Tests for js/Subscriptions.js (the rules match Ghillie for phones). Run: node tests/subscriptions_test.js
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'Subscriptions.js'), 'utf8').replace('.pragma library', '');
const S = new Function(src + '; return {isDue, nextDate, periodOf, weekStart, make, parse, serialize, put, remove, ' +
    'markPaid, due, repeatText, ymd};')();

let failed = 0;
function eq(name, got, want) {
    const g = got instanceof Date ? S.ymd(got) : JSON.stringify(got);
    const w = want instanceof Date ? S.ymd(want) : JSON.stringify(want);
    const ok = g === w;
    console.log((ok ? 'PASS' : 'FAIL') + ': ' + name + (ok ? '' : ' (got ' + g + ', want ' + w + ')'));
    failed += !ok;
}
const D = (y, m, d) => new Date(y, m - 1, d);
const mo = (day, paid, start) => ({id: 'a', name: 'VPN', address: 'C', amount: '10', day, weekly: false, paid: paid || '', start: start || ''});
const wk = (day, paid, start) => ({id: 'w', name: 'Salary', address: 'C', amount: '70', day, weekly: true, paid: paid || '', start: start || ''});

// monthly (same cases as the phone app)
eq('monthly: not due before its day', S.isDue(mo(10), D(2027, 1, 9)), false);
eq('monthly: due on its day', S.isDue(mo(10), D(2027, 1, 10)), true);
eq('monthly: still due later that month', S.isDue(mo(10), D(2027, 1, 25)), true);
eq('monthly: not due once paid that month', S.isDue(mo(10, '2027-01'), D(2027, 1, 25)), false);
eq('monthly: due again next month', S.isDue(mo(10, '2027-01'), D(2027, 2, 10)), true);
eq('monthly: next date this month', S.nextDate(mo(10), D(2027, 1, 9)), D(2027, 1, 10));
eq('monthly: next date after paying', S.nextDate(mo(10, '2027-01'), D(2027, 1, 12)), D(2027, 2, 10));
eq('monthly: across the year end', S.nextDate(mo(10, '2027-12'), D(2027, 12, 20)), D(2028, 1, 10));
eq('monthly: 31st falls on Feb 28', S.isDue(mo(31), D(2027, 2, 28)), true);
eq('monthly: 30th in a leap February', S.nextDate(mo(30, '2028-01'), D(2028, 1, 31)), D(2028, 2, 29));
eq('monthly: not due before the first date', S.isDue(mo(5, '', '2027-03-05'), D(2027, 2, 20)), false);
eq('monthly: next is the first date', S.nextDate(mo(5, '', '2027-03-05'), D(2027, 2, 20)), D(2027, 3, 5));

// weekly (2027-01-04 is a Monday)
eq('week starts Monday', S.weekStart(D(2027, 1, 7)), D(2027, 1, 4));
eq('Sunday belongs to the week before', S.weekStart(D(2027, 1, 10)), D(2027, 1, 4));
eq('weekly: due on its weekday', S.isDue(wk(1), D(2027, 1, 4)), true);
eq('weekly: still due on Sunday', S.isDue(wk(1), D(2027, 1, 10)), true);
eq('weekly: Wednesday payment not due Tuesday', S.isDue(wk(3), D(2027, 1, 5)), false);
eq('weekly: next is Wednesday', S.nextDate(wk(3), D(2027, 1, 5)), D(2027, 1, 6));
eq('weekly: paid key is the Monday', S.periodOf(wk(1), D(2027, 1, 6)), 'w2027-01-04');
eq('weekly: not due once paid that week', S.isDue(wk(1, 'w2027-01-04'), D(2027, 1, 8)), false);
eq('weekly: next week after paying', S.nextDate(wk(1, 'w2027-01-04'), D(2027, 1, 8)), D(2027, 1, 11));
eq('weekly: due again next week', S.isDue(wk(1, 'w2027-01-04'), D(2027, 1, 11)), true);
eq('weekly: across the year end', S.nextDate(wk(5, 'w2027-12-27'), D(2027, 12, 31)), D(2028, 1, 7));
eq('weekly: not before the first date', S.isDue(wk(1, '', '2027-02-01'), D(2027, 1, 25)), false);
eq('repeat text weekly', S.repeatText(wk(1)), 'every Monday');
eq('repeat text monthly', S.repeatText(mo(31)), 'last day of each month');

// form, list, storage
const m = S.make('x', 'Salary', 'C', '70', true, D(2027, 1, 6), null);
eq('make weekly from a Wednesday', [m.day, m.weekly, m.start], [3, true, '2027-01-06']);
eq('make monthly', S.make('y', 'Host', 'C', '3', false, D(2027, 1, 6), null).day, 6);
eq('switching repeat clears paid', S.make('x', 'S', 'C', '70', false, D(2027, 1, 6), wk(1, 'w2027-01-04')).paid, '');
let list = S.put([], mo(10));
list = S.put(list, wk(1));
eq('weekly listed first', list.map(x => x.id), ['w', 'a']);
list = S.markPaid(list, 'w', D(2027, 1, 6));
eq('markPaid weekly', list[0].paid, 'w2027-01-04');
eq('due list', S.due(list, D(2027, 1, 12)).map(x => x.id), ['w', 'a']);
const again = S.parse(S.serialize(list));
eq('round trip', again, list);
eq('broken data ignored', S.parse('not json'), []);
eq('bad entries dropped', S.parse(JSON.stringify([wk(8), {id: 1}, mo(10)])).map(x => x.id), ['a']);
eq('remove', S.remove(list, 'a').map(x => x.id), ['w']);

console.log(failed ? failed + ' FAILED' : 'ALL PASS');
process.exit(failed ? 1 : 0);
