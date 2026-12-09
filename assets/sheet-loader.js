// Reads the FCS Dashboard Data Google Sheet and hands the page its content.
// There is no backup copy on purpose: if the Sheet can't be read, the page says so instead of showing old numbers.
(function () {
  "use strict";

  var SHEET = {
    id: "1e20EjKrTJ3Jdv2W6FvrZ7HfIuQj2DDyMnOfnXi2cu2I",
    // Tab ids from each tab's URL (the number after gid=). Renaming a tab does not change them.
    tabs: { Settings: 201, Numbers: 202, Monthly: 203, Priorities: 204, PriorityItems: 205, BoardAsks: 206 },
    // A header each tab must have. Catches a renamed column before it shows up as missing numbers.
    need: {
      Settings: ["setting", "value"],
      Numbers: ["id", "section", "item", "value", "unit", "as of"],
      Monthly: ["year", "month", "revenue", "expenses"],
      Priorities: ["no.", "group", "priority", "status"],
      PriorityItems: ["priority no.", "heading", "item", "detail", "status"],
      BoardAsks: ["ask"]
    },
    timeoutMs: 15000
  };
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function parseCSV(text) {
    var rows = [], row = [], field = "", i = 0, q = false, c;
    while (i < text.length) {
      c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else q = false; }
        else field += c;
      } else if (c === '"') q = true;
      else if (c === ",") { row.push(field); field = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(field); rows.push(row); row = []; field = "";
      } else field += c;
      i++;
    }
    if (field !== "" || row.length) { row.push(field); rows.push(row); }
    return rows;
  }
  // Rows as objects keyed by header, in lower case. Blank rows are dropped.
  function records(name, text) {
    var rows = parseCSV(text.replace(/^﻿/, ""));
    var head = (rows[0] || []).map(function (h) { return h.trim().toLowerCase(); });
    SHEET.need[name].forEach(function (h) {
      if (head.indexOf(h) < 0) throw new Error(name + " tab has no column named " + h);
    });
    return rows.slice(1).map(function (r) {
      var o = {};
      head.forEach(function (h, j) { if (h) o[h] = (r[j] || "").trim(); });
      return o;
    }).filter(function (o) { return Object.keys(o).some(function (k) { return o[k]; }); });
  }
  // "$1,200", "62%", "(500)" and "-$500" all read as numbers. Anything else is null, never zero.
  function number(s) {
    s = String(s == null ? "" : s).trim();
    var neg = /^\(.*\)$/.test(s);
    s = s.replace(/[$,%\s()]/g, "");
    if (!/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return null;
    return neg ? -Number(s) : Number(s);
  }
  // Dates come back as 2026-12-15. A typed 12/15/2026 is read too.
  function date(s) {
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s || ""), p;
    if (m) p = [m[1], m[2], m[3]];
    else if ((m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s || ""))) p = [m[3], m[1], m[2]];
    else return "";
    return p[0] + "-" + ("0" + p[1]).slice(-2) + "-" + ("0" + p[2]).slice(-2);
  }

  function build(text) {
    var t = {};
    Object.keys(SHEET.tabs).forEach(function (n) { t[n] = records(n, text[n]); });

    var set = {};
    t.Settings.forEach(function (r) { set[r.setting.toLowerCase()] = r.value; });
    var year = number(set["reporting year"]);

    var rows = t.Numbers.filter(function (r) { return r.item; }).map(function (r) {
      var unit = r.unit.toLowerCase();
      return { id: r.id, section: r.section, label: r.item, unit: unit, asOf: date(r["as of"]),
        value: unit === "text" ? r.value : number(r.value) };
    });

    var months = MON.map(function (m) { return { m: m, rev: null, exp: null }; });
    t.Monthly.forEach(function (r) {
      var i = MON.indexOf(r.month.slice(0, 3));
      if (i < 0 || number(r.year) !== year) return;
      months[i].rev = number(r.revenue); months[i].exp = number(r.expenses);
    });

    var priorities = t.Priorities.filter(function (r) { return r.priority; }).map(function (r) {
      return { no: r["no."], group: r.group || "Other", name: r.priority, status: r.status, items: [] };
    });
    t.PriorityItems.forEach(function (r) {
      if (!r.item) return;
      var p = priorities.filter(function (x) { return x.no === r["priority no."]; })[0];
      if (p) p.items.push({ heading: r.heading, name: r.item, detail: r.detail, status: r.status });
    });

    return {
      settings: { meeting: set["board meeting"] || "", asOf: date(set["dashboard as of"]), lastMeeting: date(set["last board meeting"]), year: year },
      rows: rows, months: months, priorities: priorities,
      asks: t.BoardAsks.map(function (r) { return r.ask; }).filter(Boolean)
    };
  }

  function fetchTab(name) {
    var url = "https://docs.google.com/spreadsheets/d/" + SHEET.id + "/export?format=csv&gid=" + SHEET.tabs[name];
    return fetch(url, { cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error(name + ": " + r.status);
      return r.text();
    }).then(function (text) {
      if (/^\s*</.test(text)) throw new Error(name + ": not shared");
      return text;
    });
  }
  function load() {
    var names = Object.keys(SHEET.tabs);
    var timer = new Promise(function (_, no) { setTimeout(function () { no(new Error("timed out")); }, SHEET.timeoutMs); });
    return Promise.race([Promise.all(names.map(fetchTab)), timer]).then(function (list) {
      var text = {};
      names.forEach(function (n, i) { text[n] = list[i]; });
      return build(text);
    });
  }

  window.FCS_SHEET = { load: load, build: build };
})();
