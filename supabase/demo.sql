-- Sample data for the demo account. Run it in the Supabase SQL editor after
-- creating the demo user under Authentication. Safe to run again: it replaces
-- the demo's transactions and bills, with dates counted back from today.
do $$
declare
  -- Change this if the demo user has another address.
  demo_email constant text := 'demo@mdr.example';
  demo_id uuid;
begin
  select u.id into demo_id from auth.users as u where u.email = demo_email;
  if demo_id is null then
    raise exception 'No user with the email %. Create it first.', demo_email;
  end if;

  -- Lifts the protection from migration 0010 so the metadata can be reset.
  update auth.users
  set raw_app_meta_data = raw_app_meta_data - 'demo'
  where id = demo_id;

  -- Clears anything stored on the account, then marks it as read-only again.
  update auth.users
  set
    raw_user_meta_data = '{"email_verified": true}'::jsonb,
    raw_app_meta_data =
      coalesce(raw_app_meta_data, '{}'::jsonb) || '{"demo": true}'::jsonb
  where id = demo_id;

  -- Removes any second sign-in step a visitor added.
  delete from auth.mfa_factors where user_id = demo_id;

  update public.profiles set display_name = 'Mark S.' where id = demo_id;

  delete from public.transactions where user_id = demo_id;
  delete from public.bills where user_id = demo_id;

  -- days_ago keeps the data recent whenever this runs.
  insert into public.transactions
    (user_id, type, name, amount, category_id, payment_method, occurred_on)
  select
    demo_id, sample.type::public.txn_type, sample.name, sample.amount,
    category.id, sample.method::public.payment_method,
    current_date - (month.back * 30 + sample.days_ago)
  from (values
    ('income',  'Monthly salary',     32000.00, 'Salary',              'bdo',      12),
    ('income',  'Allowance',           2500.00, 'Allowance',           'gcash',     5),
    ('expense', 'Grocery run',         1870.75, 'Groceries',           'cash',      0),
    ('expense', 'Lunch with MDR team',  420.00, 'Food',                'gcash',     0),
    ('expense', 'Jeepney and train',    186.00, 'Transport',           'cash',      1),
    ('expense', 'Electricity bill',    2145.30, 'Bills and utilities', 'bdo',       3),
    ('expense', 'Netflix',              549.00, 'Subscriptions',       'bdo',       4),
    ('expense', 'Coffee',               165.00, 'Food',                'maribank',  6),
    ('expense', 'Pharmacy',             612.50, 'Health',              'gcash',     8),
    ('expense', 'Work shoes',          1799.00, 'Shopping',            'maribank', 10),
    ('expense', 'Phone loan payment',  1500.00, 'Loans and debt',      'bdo',      11),
    ('expense', 'Online course',        899.00, 'Education',           'gcash',    15),
    ('expense', 'Movie night',          680.00, 'Entertainment',       'cash',     17),
    ('expense', 'Weekend groceries',   1342.20, 'Groceries',           'gcash',    21),
    ('income',  'Shopee refund',        349.00, 'Refunds',             'gcash',    23),
    ('expense', 'Water bill',           486.00, 'Bills and utilities', 'gcash',    24),
    ('expense', 'Dinner out',          1150.00, 'Food',                'bdo',      26)
  ) as sample (type, name, amount, category, method, days_ago)
  cross join generate_series(0, 2) as month (back)
  join public.categories as category
    on category.user_id is null
    and category.name = sample.category
    and category.type = sample.type::public.txn_type;

  insert into public.bills
    (user_id, name, amount, category_id, payment_method, frequency,
     due_day, next_due_date)
  select
    demo_id, sample.name, sample.amount, category.id,
    sample.method::public.payment_method,
    sample.frequency::public.bill_frequency,
    case when sample.frequency in ('monthly', 'yearly')
      then extract(day from current_date + sample.due_in)::smallint
    end,
    current_date + sample.due_in
  from (values
    ('Internet',          1699.00, 'Bills and utilities', 'bdo',      'monthly', -2),
    ('Netflix',            549.00, 'Subscriptions',       'bdo',      'monthly',  3),
    ('Electricity',       2200.00, 'Bills and utilities', 'gcash',    'monthly',  6),
    ('Phone loan',        1500.00, 'Loans and debt',      'bdo',      'monthly', 14),
    ('Rice delivery',      650.00, 'Groceries',           'cash',     'weekly',   2),
    ('Domain renewal',     780.00, 'Subscriptions',       'maribank', 'yearly',  40)
  ) as sample (name, amount, category, method, frequency, due_in)
  join public.categories as category
    on category.user_id is null
    and category.name = sample.category
    and category.type = 'expense';
end;
$$;
