.pragma library
// Copyright (c) 2026, The CAMO Project. BSD-3-Clause, see LICENSE.
//
// Saved weekly or monthly payments ("subscriptions"), the same rules as Ghillie for phones. Ghillie never sends on its
// own: when a payment is due it shows as due, and the user pays it through the normal Send review and confirmation.
// Why not automatic: a wallet that pays by itself must keep its keys unlocked in the background.
//
// A subscription: {id, name, address, amount (string, CAMO), day, weekly (bool), paid (period key or ""), start
// ("yyyy-mm-dd" or "")}. Monthly: day 1..31 (29-31 fall on the last day of shorter months). Weekly: day 1..7
// (Monday = 1). paid: "yyyy-mm" for monthly, "w" + that week's Monday "yyyy-mm-dd" for weekly.

function pad(n) { return (n < 10 ? "0" : "") + n; }
function ymd(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
function monthOf(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1); }
function dateOnly(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
function weekday(d) { var w = d.getDay(); return w === 0 ? 7 : w; } // Monday = 1 ... Sunday = 7
function weekStart(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() - (weekday(d) - 1)); }
function weekOf(d) { return "w" + ymd(weekStart(d)); }
function daysIn(y, m0) { return new Date(y, m0 + 1, 0).getDate(); } // m0: 0..11
function parseYmd(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || "").trim());
    if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    return d.getMonth() === +m[2] - 1 && d.getDate() === +m[3] ? d : null;
}

function periodOf(s, d) { return s.weekly ? weekOf(d) : monthOf(d); }
function dayIn(s, y, m0) { var n = daysIn(y, m0); return s.day > n ? n : s.day; }
function beforeStart(s, d) { var st = parseYmd(s.start); return st !== null && dateOnly(d) < st; }

function isDue(s, now) {
    if (beforeStart(s, now)) return false;
    var reached = s.weekly ? weekday(now) >= s.day : now.getDate() >= dayIn(s, now.getFullYear(), now.getMonth());
    return reached && s.paid !== periodOf(s, now);
}

// The next date this payment is (or was) due, today included when it is still unpaid.
function nextDate(s, now) {
    var today = dateOnly(now);
    if (beforeStart(s, now)) return parseYmd(s.start);
    if (isDue(s, now)) return today;
    if (s.weekly) {
        var mon = weekStart(now);
        var thisWeek = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + s.day - 1);
        if (s.paid !== weekOf(now) && thisWeek >= today) return thisWeek;
        return new Date(thisWeek.getFullYear(), thisWeek.getMonth(), thisWeek.getDate() + 7);
    }
    var thisMonth = new Date(now.getFullYear(), now.getMonth(), dayIn(s, now.getFullYear(), now.getMonth()));
    if (s.paid !== monthOf(now) && thisMonth >= today) return thisMonth;
    var y = now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear(), m0 = (now.getMonth() + 1) % 12;
    return new Date(y, m0, dayIn(s, y, m0));
}

// "Every Monday" / "Day 5 of each month" / "Last day of each month"
var WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function repeatText(s) {
    if (s.weekly) return "every " + WEEKDAYS[s.day - 1];
    return (s.day === 31 ? "last day" : "day " + s.day) + " of each month";
}
function shortDate(d) { return MONTHS[d.getMonth()] + " " + d.getDate(); }

// Make a subscription from the form: the repeat day comes from the first payment date.
function make(id, name, address, amount, weekly, first, old) {
    return {
        id: id, name: name, address: address, amount: amount, weekly: !!weekly,
        day: weekly ? weekday(first) : first.getDate(),
        // a period already paid stays paid, unless the repeat changed
        paid: old && !!old.weekly === !!weekly ? (old.paid || "") : "",
        start: ymd(first)
    };
}

function valid(s) {
    return s && typeof s.id === "string" && typeof s.name === "string" && typeof s.address === "string" &&
        typeof s.amount === "string" && typeof s.day === "number" && s.day >= 1 && s.day <= (s.weekly ? 7 : 31);
}

function parse(json) {
    try {
        var list = JSON.parse(json || "[]");
        if (!Array.isArray(list)) return [];
        var out = [];
        for (var i = 0; i < list.length; i++) {
            var s = list[i];
            if (!s || typeof s !== "object") continue;
            s.weekly = !!s.weekly;
            s.paid = s.paid || "";
            s.start = s.start || "";
            if (valid(s)) out.push(s);
        }
        return sorted(out);
    } catch (e) {
        return [];
    }
}

function sorted(list) {
    return list.slice().sort(function (a, b) {
        if (a.weekly !== b.weekly) return a.weekly ? -1 : 1; // weekly first
        return a.day - b.day;
    });
}

function serialize(list) { return JSON.stringify(list); }

function put(list, s) {
    var out = list.filter(function (x) { return x.id !== s.id; });
    out.push(s);
    return sorted(out);
}

function remove(list, id) { return list.filter(function (x) { return x.id !== id; }); }

function markPaid(list, id, now) {
    return list.map(function (x) {
        if (x.id !== id) return x;
        var c = JSON.parse(JSON.stringify(x));
        c.paid = periodOf(c, now);
        return c;
    });
}

function due(list, now) { return list.filter(function (x) { return isDue(x, now); }); }
