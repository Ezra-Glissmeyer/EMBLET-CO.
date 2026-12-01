-- =====================================================================
-- Emblet Co. Mini-ERP  |  05_public_storefront.sql   (re-runnable)
-- The PUBLIC storefront: anyone can browse, place a guest pickup order
-- and track it, WITHOUT logging in.
--
-- Run it on its own in the Supabase SQL Editor; it creates/replaces four
-- functions and changes no data, tables, policies or existing grants.
-- Run order: always AFTER 03_rls.sql (03 removes anonymous access from
-- every function, so re-run this file whenever 03 is re-run).
--
-- Security model: the anonymous role gets EXECUTE on these four
-- functions only. It still has no access to any table or view. Each
-- function is SECURITY DEFINER and returns only public-safe data.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Catalogue: same columns as v_catalog. No costs, barcodes, suppliers
--    or reorder data; availability only at sellable, non-Workshop locations.
-- ---------------------------------------------------------------------
create or replace function public.fn_public_catalog()
returns table(id int, sku text, name text, item_type text, category text, scent_family text, scent_notes text,
              description text, price numeric, color_hex text, accent_hex text, availability jsonb)
language sql stable security definer set search_path = public as $$
  select i.id, i.sku, i.name, i.item_type, i.category, i.scent_family, i.scent_notes, i.description, i.price,
         i.color_hex, i.accent_hex,
         coalesce((select jsonb_object_agg(b.location_code, greatest(b.qty, 0)::int)
                     from inventory_balances b join locations l on l.code = b.location_code
                    where b.item_id = i.id and l.sellable and l.code not in ('WKS','QAH')), '{}'::jsonb)
    from items i
   where i.active and i.item_type in ('finished','kit','resale')
$$;

-- ---------------------------------------------------------------------
-- 2. Store info for the public site header/footer (anonymous users can't
--    read locations or settings): pickup locations + public company info.
-- ---------------------------------------------------------------------
create or replace function public.fn_public_store_info()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'company_name', s.company_name, 'tagline', s.tagline, 'address', s.address, 'phone', s.phone,
    'return_policy', s.return_policy,
    'locations', coalesce((select jsonb_agg(jsonb_build_object('code', l.code, 'name', l.name) order by l.sort)
                             from locations l where l.sellable and l.code not in ('WKS','QAH')), '[]'::jsonb))
  from settings s where s.id = 1
$$;

-- ---------------------------------------------------------------------
-- 3. Guest checkout for in-store pickup.
--    Always retail: never wholesale prices or terms, and client-sent prices or
--    discounts are ignored (lines are rebuilt as {item_id, qty} only).
--    Goes through app._create_so like every other sales order, so inventory,
--    MRP, backorders and Realtime all see it.
-- ---------------------------------------------------------------------
create or replace function public.place_guest_pickup_order(
  p_name text, p_email text, p_phone text, p_location text, p_requested_date date,
  p_lines jsonb, p_notes text, p_website text default null)
returns jsonb language plpgsql volatile security definer set search_path = public, app as $$
declare
  v_name text := btrim(coalesce(p_name, '')); v_email text := lower(btrim(coalesce(p_email, '')));
  v_phone text := nullif(btrim(coalesce(p_phone, '')), ''); v_notes text := nullif(btrim(coalesce(p_notes, '')), '');
  v_loc record; v_today date := app.today(); v_lines jsonb := '[]'; v_seen int[] := '{}';
  ln jsonb; v_item int; v_qty numeric; it record; i int; v_open int; v_cust record; v_cust_id int; v_id int; so record;
begin
  -- honeypot: real visitors never see or fill the "website" field. Quietly accept and do nothing.
  if coalesce(btrim(p_website), '') <> '' then
    return jsonb_build_object('status', 'received', 'so_no', null,
                              'message', 'Thanks! We received your request and will be in touch.');
  end if;

  if length(v_name) < 2 or length(v_name) > 100 then raise exception 'Please enter your name.'; end if;
  if length(v_email) > 200 or v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[a-z]{2,}$' then
    raise exception 'Please enter a valid email address.';
  end if;
  if length(coalesce(v_phone, '')) > 40 then raise exception 'Phone number is too long.'; end if;
  if length(coalesce(v_notes, '')) > 500 then raise exception 'Notes must be 500 characters or fewer.'; end if;

  select code, name into v_loc from locations where code = p_location and sellable and code not in ('WKS','QAH');
  if v_loc.code is null then raise exception 'Choose a pickup location.'; end if;
  if p_requested_date is null or p_requested_date < v_today or p_requested_date > v_today + 60 then
    raise exception 'Choose a pickup date between today and %.', to_char(v_today + 60, 'Mon FMDD');
  end if;
  if v_loc.code = 'STR' and extract(dow from p_requested_date) = 0 then
    raise exception '% is closed on Sundays — please pick another day.', v_loc.name;
  end if;

  if p_lines is null or jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) = 0 then
    raise exception 'Your bag is empty.';
  end if;
  if jsonb_array_length(p_lines) > 20 then raise exception 'Please order at most 20 different products at once.'; end if;
  for i in 0 .. jsonb_array_length(p_lines) - 1 loop
    ln := p_lines -> i;
    if jsonb_typeof(ln) <> 'object' or jsonb_typeof(ln -> 'item_id') <> 'number' or jsonb_typeof(ln -> 'qty') <> 'number' then
      raise exception 'Line % is not valid.', i + 1;
    end if;
    v_item := (ln ->> 'item_id')::numeric::int; v_qty := (ln ->> 'qty')::numeric;
    if v_qty <> trunc(v_qty) or v_qty < 1 or v_qty > 50 then raise exception 'Quantities must be whole numbers from 1 to 50.'; end if;
    select id, name into it from items where id = v_item and active and item_type in ('finished','kit','resale');
    if it.id is null then raise exception 'One of the products in your bag is no longer available.'; end if;
    if it.id = any(v_seen) then raise exception '% is in your bag twice — combine them into one line.', it.name; end if;
    v_seen := v_seen || it.id;
    v_lines := v_lines || jsonb_build_object('item_id', it.id, 'qty', v_qty);   -- nothing else passes through
  end loop;

  -- one email at a time, so two quick submissions can't both slip past the limit
  perform pg_advisory_xact_lock(hashtext('guest-order:' || v_email));
  select count(*) into v_open from sales_orders o join customers c on c.id = o.customer_id
   where lower(c.email) = v_email and o.channel = 'ONLINE_PICKUP' and o.status in ('ORDER_PLACED','PARTIALLY_FULFILLED');
  if v_open >= 5 then
    raise exception 'This email already has % open pickup orders. Please pick those up or call us before ordering more.', v_open;
  end if;

  -- customer: an existing RETAIL record with this email (a login account first), otherwise a new guest record.
  -- Wholesale records are never used, so a guest can never get wholesale prices or Net terms.
  select id, user_id, phone into v_cust from customers
   where lower(email) = v_email and customer_type = 'retail'
   order by (user_id is not null) desc, id limit 1;
  if v_cust.id is null then
    insert into customers(name, customer_type, contact_name, email, phone, terms_days)
    values (v_name, 'retail', v_name, v_email, v_phone, 0) returning id into v_cust_id;
  else
    v_cust_id := v_cust.id;
    if v_cust.user_id is null and v_cust.phone is null and v_phone is not null then
      update customers set phone = v_phone where id = v_cust_id;
    end if;
  end if;

  v_id := app._create_so(v_cust_id, 'ONLINE_PICKUP', v_loc.code, p_requested_date, v_lines,
            concat_ws(' | ', 'Guest checkout: ' || v_name || ' · ' || v_email || coalesce(' · ' || v_phone, ''), v_notes),
            now(), null);

  select * into so from sales_orders where id = v_id;
  return jsonb_build_object(
    'status', 'placed', 'so_no', so.so_no, 'name', v_name, 'email', v_email,
    'location_code', v_loc.code, 'location_name', v_loc.name, 'requested_date', so.requested_date,
    'lines', (select jsonb_agg(jsonb_build_object('name', i2.name, 'qty', l.qty_ordered, 'unit_price', l.unit_price) order by l.line_no)
                from so_lines l join items i2 on i2.id = l.item_id where l.so_id = v_id),
    'subtotal', (select sum(l.qty_ordered * l.unit_price) from so_lines l where l.so_id = v_id),
    'message', 'Pay at pickup. Utah sales tax is added at the register.');
end $$;

-- ---------------------------------------------------------------------
-- 4. Track an order: only with the matching order number AND email.
-- ---------------------------------------------------------------------
create or replace function public.fn_public_order_status(p_so_no text, p_email text)
returns jsonb language plpgsql stable security definer set search_path = public, app as $$
declare so record;
begin
  select o.id, o.so_no, o.status, o.channel, o.location_code, l.name location_name, o.order_date, o.requested_date
    into so
    from sales_orders o join customers c on c.id = o.customer_id join locations l on l.code = o.location_code
   where upper(o.so_no) = upper(btrim(coalesce(p_so_no, '')))
     and c.email is not null and lower(c.email) = lower(btrim(coalesce(p_email, '')));
  if so.id is null then raise exception 'Order not found. Check the order number and the email you used.'; end if;
  return jsonb_build_object(
    'so_no', so.so_no, 'status', so.status, 'channel', so.channel,
    'location_code', so.location_code, 'location_name', so.location_name,
    'order_date', so.order_date, 'requested_date', so.requested_date,
    'lines', (select jsonb_agg(jsonb_build_object('name', i.name, 'qty_ordered', l.qty_ordered,
                                                   'qty_fulfilled', l.qty_fulfilled, 'unit_price', l.unit_price) order by l.line_no)
                from so_lines l join items i on i.id = l.item_id where l.so_id = so.id));
end $$;

-- ---------------------------------------------------------------------
-- 5. Grants: these four functions only. No table or view is granted to anon.
-- ---------------------------------------------------------------------
revoke all on function public.fn_public_catalog() from public;
revoke all on function public.fn_public_store_info() from public;
revoke all on function public.place_guest_pickup_order(text, text, text, text, date, jsonb, text, text) from public;
revoke all on function public.fn_public_order_status(text, text) from public;
grant execute on function public.fn_public_catalog() to anon, authenticated;
grant execute on function public.fn_public_store_info() to anon, authenticated;
grant execute on function public.place_guest_pickup_order(text, text, text, text, date, jsonb, text, text) to anon, authenticated;
grant execute on function public.fn_public_order_status(text, text) to anon, authenticated;

-- make the API see the new functions right away
notify pgrst, 'reload schema';
