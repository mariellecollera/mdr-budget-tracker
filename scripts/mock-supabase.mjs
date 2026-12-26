// A local stand-in for Supabase, so the app can be tried without a database.
// Made-up data only, kept in memory. It does not run the database's rules, so
// passing here says nothing about the migrations.
import http from "node:http";

/** Must match VITE_SUPABASE_URL in .env.mock. */
export const PORT = 54999;

const iso = (daysAgo) =>
  new Date(Date.now() - daysAgo * 864e5).toLocaleDateString("en-CA");

const categories = [
  ["salary", "Salary", "income"],
  ["allowance", "Allowance", "income"],
  ["gifts", "Gifts", "income"],
  ["refunds", "Refunds", "income"],
  ["other-i", "Other", "income"],
  ["food", "Food", "expense"],
  ["groceries", "Groceries", "expense"],
  ["transport", "Transport", "expense"],
  ["utilities", "Bills and utilities", "expense"],
  ["subs", "Subscriptions", "expense"],
  ["loans", "Loans and debt", "expense"],
  ["shopping", "Shopping", "expense"],
  ["health", "Health", "expense"],
  ["education", "Education", "expense"],
  ["fun", "Entertainment", "expense"],
  ["other-e", "Other", "expense"],
].map(([id, name, type]) => ({ id, name, type }));

const categoryById = (id) => categories.find((c) => c.id === id);

let rows = [
  ["a1", "Monthly salary", 32000, "salary", 4],
  ["a2", "Grocery run", 1870.75, "groceries", 0],
  ["a3", "Lunch with MDR team", 420, "food", 0],
  ["a4", "Netflix", 549, "subs", 2],
].map(([id, name, amount, category, daysAgo]) => ({
  id,
  name,
  amount,
  category_id: category,
  type: categoryById(category).type,
  occurred_on: iso(daysAgo),
  payment_method: "gcash",
  note: id === "a3" ? "Split with Dylan and Irving" : null,
  bill_id: id === "a4" ? "mock-bill" : null,
}));

// Older entries, enough for "Load more".
const PAST = [
  ["Jeepney fare", 26, "transport", "cash"],
  ["Coffee", 145, "food", "maribank"],
  ["Electric bill", 2140.5, "utilities", "bdo"],
  ["Pharmacy", 612.5, "health", "gcash"],
  ["Allowance", 2500, "allowance", "gcash"],
  ["Movie night", 680, "fun", "cash"],
];
for (let i = 0; i < 56; i += 1) {
  const [name, amount, category, method] = PAST[i % PAST.length];
  rows.push({
    id: `p${i}`,
    name,
    amount,
    category_id: category,
    type: categoryById(category).type,
    occurred_on: iso(5 + i),
    payment_method: method,
    note: null,
    bill_id: category === "utilities" ? "mock-bill" : null,
  });
}
let nextId = 1;

// Bills, dated from today so the groups are always filled.
const BILL_DATA = [
  ["Water", 450, "utilities", "cash", "monthly", -2],
  ["Internet", 1699, "utilities", "bdo", "monthly", 6],
  ["Netflix", 549, "subs", "maribank", "monthly", 3],
  ["Phone load", 300, "utilities", "gcash", "monthly", 9],
  ["Rent share", 3000, "other-e", "bdo", "monthly", 14],
  ["Car insurance", 12500, "loans", "bdo", "yearly", 95],
  ["Gym pass", 800, "health", "gcash", "weekly", 0],
  ["Laptop loan", 4200, "loans", "bdo", "once", 20],
];
for (let i = 0; i < 18; i += 1) {
  BILL_DATA.push([`Service plan ${i + 1}`, 100 + i * 25, "subs", "gcash", "monthly", 21 + i]);
}
const dueDay = (date, frequency) =>
  frequency === "monthly" || frequency === "yearly" ? Number(date.slice(8)) : null;
let bills = BILL_DATA.map(([name, amount, category, method, frequency, ahead], i) => {
  const next_due_date = iso(-ahead);
  return {
    id: `b${i + 1}`,
    name,
    amount,
    category_id: category,
    payment_method: method,
    frequency,
    due_day: dueDay(next_due_date, frequency),
    next_due_date,
    is_active: true,
    note: null,
  };
});
let nextBillId = 1;

/** Moves a bill on after a payment, as the pay_bill function does. */
function advance(bill) {
  if (bill.frequency === "once") return { ...bill, is_active: false };
  const [y, m, d] = bill.next_due_date.split("-").map(Number);
  if (bill.frequency === "weekly") {
    const next = new Date(Date.UTC(y, m - 1, d + 7));
    return { ...bill, next_due_date: next.toISOString().slice(0, 10) };
  }
  const wanted = bill.due_day ?? d;
  const first = new Date(Date.UTC(y, m - 1 + (bill.frequency === "monthly" ? 1 : 12), 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const next = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), Math.min(wanted, last)));
  return { ...bill, due_day: wanted, next_due_date: next.toISOString().slice(0, 10) };
}

const billWithCategory = (bill) => ({
  ...bill,
  categories: { name: categoryById(bill.category_id).name },
});

/** The bills a list request asks for. */
function filteredBills(params) {
  const equals = (name) => params.get(name)?.replace(/^eq\./, "");
  let list = [...bills].sort(
    (a, b) =>
      a.next_due_date.localeCompare(b.next_due_date) ||
      a.name.localeCompare(b.name),
  );

  const id = equals("id");
  if (id) list = list.filter((b) => b.id === id);
  if (equals("is_active") !== undefined) {
    list = list.filter((b) => String(b.is_active) === equals("is_active"));
  }
  const search = params.get("name")?.match(/^ilike\.%(.*)%$/)?.[1];
  if (search) {
    const wanted = search.toLowerCase();
    list = list.filter((b) => b.name.toLowerCase().includes(wanted));
  }
  const method = equals("payment_method");
  if (method) list = list.filter((b) => b.payment_method === method);
  for (const bound of params.getAll("next_due_date")) {
    const [operator, date] = bound.split(".");
    const keep = {
      lt: (d) => d < date,
      gt: (d) => d > date,
      gte: (d) => d >= date,
      lte: (d) => d <= date,
    }[operator];
    if (keep) list = list.filter((b) => keep(b.next_due_date));
  }

  const offset = Number(params.get("offset") ?? 0);
  const limit = Number(params.get("limit") ?? list.length);
  return list.slice(offset, offset + limit);
}

const withCategory = (row) => ({
  ...row,
  categories: { name: categoryById(row.category_id).name },
});

const encode = (value) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");

/** An address starting with "demo" signs in as the read-only demo. */
function userFor(email) {
  const demo = email.startsWith("demo");
  return {
    id: demo ? "demo-user" : "test-user",
    email,
    aud: "authenticated",
    role: "authenticated",
    app_metadata: demo ? { demo: true } : {},
    user_metadata: {},
    created_at: new Date().toISOString(),
  };
}

function sessionFor(email) {
  const user = userFor(email);
  const expires = Math.floor(Date.now() / 1000) + 3600;
  const claims = { sub: user.id, email, exp: expires };
  return {
    access_token: `${encode({ alg: "HS256" })}.${encode(claims)}.c2ln`,
    refresh_token: encode({ email }),
    token_type: "bearer",
    expires_in: 3600,
    expires_at: expires,
    user,
  };
}

/** Who sent the request, read from its token, so tabs don't mix users. */
function requester(request) {
  try {
    const [, claims] = request.headers.authorization.split(".");
    const { email } = JSON.parse(Buffer.from(claims, "base64url").toString());
    return email ? userFor(email) : null;
  } catch {
    return null;
  }
}

function summary({ start, end }) {
  const list = rows.filter(
    (r) =>
      (!start || r.occurred_on >= start) && (!end || r.occurred_on <= end),
  );
  const total = (type) =>
    list.filter((r) => r.type === type).reduce((sum, r) => sum + r.amount, 0);

  const byCategory = {};
  for (const row of list) {
    const { id, name, type } = categoryById(row.category_id);
    byCategory[id] ??= { name, type, total: 0 };
    byCategory[id].total += row.amount;
  }

  return {
    income: total("income"),
    expenses: total("expense"),
    transaction_count: list.length,
    by_category: Object.values(byCategory).sort((a, b) => b.total - a.total),
  };
}

/** The rows a transaction list request asks for. */
function filtered(params) {
  const equals = (name) => params.get(name)?.replace(/^eq\./, "");
  let list = [...rows].sort((a, b) =>
    b.occurred_on.localeCompare(a.occurred_on),
  );

  const id = equals("id");
  if (id) list = list.filter((r) => r.id === id);

  const search = params.get("name")?.match(/^ilike\.%(.*)%$/)?.[1];
  if (search) {
    const wanted = search.toLowerCase();
    list = list.filter((r) => r.name.toLowerCase().includes(wanted));
  }

  const type = equals("type");
  if (type) list = list.filter((r) => r.type === type);

  const method = equals("payment_method");
  if (method) list = list.filter((r) => r.payment_method === method);

  for (const bound of params.getAll("occurred_on")) {
    const [operator, date] = bound.split(".");
    list = list.filter((r) =>
      operator === "gte" ? r.occurred_on >= date : r.occurred_on <= date,
    );
  }

  const ids = params.get("category_id")?.match(/^in\.\((.*)\)$/)?.[1];
  if (ids !== undefined) {
    const wanted = ids.split(",").map((v) => v.replaceAll('"', ""));
    list = list.filter((r) => wanted.includes(r.category_id));
  }

  const offset = Number(params.get("offset") ?? 0);
  const limit = Number(params.get("limit") ?? list.length);
  return list.slice(offset, offset + limit);
}

function handle(request, url, body, send) {
  const path = url.pathname;
  const user = requester(request);
  const noRow = { code: "PGRST116", message: "no rows" };

  if (path === "/auth/v1/token") {
    if (body.password === "wrong-password") {
      return send(400, {
        code: "invalid_credentials",
        error_code: "invalid_credentials",
        msg: "Invalid login credentials",
      });
    }
    const email =
      body.email ??
      JSON.parse(Buffer.from(body.refresh_token, "base64url").toString()).email;
    return send(200, sessionFor(email));
  }
  if (path === "/auth/v1/signup") {
    return send(200, { id: "new-user", email: body.email });
  }
  if (path === "/auth/v1/recover" || path === "/auth/v1/resend") {
    return send(200, {});
  }
  if (path === "/auth/v1/logout") return send(204);
  if (path === "/auth/v1/user") return send(200, user);

  if (path === "/rest/v1/profiles") {
    const name = user?.id === "demo-user" ? "Mark S." : "Helly R.";
    return send(200, { display_name: name });
  }
  if (path === "/rest/v1/categories") return send(200, categories);
  if (path === "/rest/v1/rpc/get_period_summary") {
    return send(200, summary(body));
  }

  if (path === "/rest/v1/transactions") {
    const id = url.searchParams.get("id")?.replace(/^eq\./, "");

    const reads = request.method === "GET" || request.method === "HEAD";
    if (!reads && user?.id === "demo-user") {
      return request.method === "POST"
        ? send(403, { code: "42501", message: "row-level security" })
        : send(406, noRow);
    }
    if (request.method === "POST") {
      const row = { id: `n${nextId++}`, ...body };
      rows = [row, ...rows];
      return send(201, withCategory(row));
    }
    if (request.method === "PATCH") {
      rows = rows.map((r) => (r.id === id ? { ...r, ...body } : r));
      const row = rows.find((r) => r.id === id);
      return row ? send(200, withCategory(row)) : send(406, noRow);
    }
    if (request.method === "DELETE") {
      rows = rows.filter((r) => r.id !== id);
      return send(200, { id });
    }

    // A HEAD request only asks how many rows match.
    if (request.method === "HEAD") {
      const count = filtered(url.searchParams).length;
      return send(200, undefined, { "Content-Range": `*/${count}` });
    }
    const list = filtered(url.searchParams).map(withCategory);
    if (request.headers.accept?.includes("vnd.pgrst.object")) {
      return list[0] ? send(200, list[0]) : send(406, noRow);
    }
    return send(200, list);
  }

  if (path === "/rest/v1/rpc/pay_bill") {
    if (user?.id === "demo-user") {
      return send(403, { code: "42501", message: "row-level security" });
    }
    const bill = bills.find((b) => b.id === body.bill_id && b.is_active);
    if (!bill) {
      return send(404, { code: "P0002", message: "Bill not found or already paid" });
    }
    const payment = {
      id: `n${nextId++}`,
      name: bill.name,
      amount: body.amount,
      category_id: bill.category_id,
      type: "expense",
      occurred_on: body.paid_on,
      payment_method: bill.payment_method,
      note: null,
      bill_id: bill.id,
    };
    rows = [payment, ...rows];
    bills = bills.map((b) => (b.id === bill.id ? advance(b) : b));
    return send(200, payment);
  }

  if (path === "/rest/v1/bills") {
    const id = url.searchParams.get("id")?.replace(/^eq\./, "");

    const reads = request.method === "GET" || request.method === "HEAD";
    if (!reads && user?.id === "demo-user") {
      return request.method === "POST"
        ? send(403, { code: "42501", message: "row-level security" })
        : send(406, noRow);
    }
    if (request.method === "POST") {
      const row = { id: `nb${nextBillId++}`, ...body };
      bills = [row, ...bills];
      return send(201, billWithCategory(row));
    }
    if (request.method === "PATCH") {
      bills = bills.map((b) => (b.id === id ? { ...b, ...body } : b));
      const row = bills.find((b) => b.id === id);
      return row ? send(200, billWithCategory(row)) : send(406, noRow);
    }
    if (request.method === "DELETE") {
      bills = bills.filter((b) => b.id !== id);
      rows = rows.map((r) => (r.bill_id === id ? { ...r, bill_id: null } : r));
      return send(200, { id });
    }
    if (request.method === "HEAD") {
      const count = filteredBills(url.searchParams).length;
      return send(200, undefined, { "Content-Range": `*/${count}` });
    }
    const list = filteredBills(url.searchParams).map(billWithCategory);
    if (request.headers.accept?.includes("vnd.pgrst.object")) {
      return list[0] ? send(200, list[0]) : send(406, noRow);
    }
    return send(200, list);
  }

  send(404, { message: "Not available in mock mode" });
}

/** Starts the fake backend. It listens on this computer only. */
export function startMockSupabase() {
  const server = http.createServer((request, response) => {
    const send = (status, data, headers) => {
      response.writeHead(status, {
        ...headers,
        "Access-Control-Expose-Headers": "Content-Range",
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers":
          "authorization, apikey, content-type, prefer, accept, x-client-info, accept-profile, content-profile, x-supabase-api-version",
        "Access-Control-Allow-Methods": "GET,HEAD,POST,PUT,PATCH,DELETE,OPTIONS",
      });
      response.end(data === undefined ? "" : JSON.stringify(data));
    };

    let text = "";
    request.on("data", (chunk) => (text += chunk));
    request.on("end", () => {
      if (request.method === "OPTIONS") return send(204);
      try {
        const url = new URL(request.url, "http://127.0.0.1");
        handle(request, url, text ? JSON.parse(text) : {}, send);
      } catch (error) {
        console.error(error);
        send(500, { message: "The mock backend failed" });
      }
    });
  });

  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(PORT, "127.0.0.1", () => resolve(server));
  });
}
