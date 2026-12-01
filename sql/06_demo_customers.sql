-- =====================================================================
-- Emblet Co. Mini-ERP  |  06_demo_customers.sql   (re-runnable)
-- Two extra customer logins for the class presentation:
--   Dr. Wright  (drwright@emblet.test)     Eli Hansen (eli.hansen@emblet.test)
-- Passwords are in the README. Safe to run any time: it adds or updates
-- these two only and touches no other data. Run it after 04_seed.sql
-- (the seed removes every @emblet.test login), e.g. via the Database
-- workflow, which runs it automatically.
-- =====================================================================
do $$
declare u record; v_id uuid;
begin
  for u in select * from (values
      ('e0000000-0000-4000-8000-000000000021'::uuid, 'drwright@emblet.test', 'Dr. Wright', '(801) 555-0240', '1 Business Bldg', 'Provo'),
      ('e0000000-0000-4000-8000-000000000022'::uuid, 'eli.hansen@emblet.test', 'Eli Hansen', '(801) 555-0241', '412 N 300 W', 'Orem'))
      v(id, email, name, phone, address, city) loop
    select id into v_id from auth.users where lower(email) = u.email;
    if v_id is null then
      v_id := u.id;
      -- the signup trigger (03_rls.sql) creates the profile + retail customer record
      insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                              raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                              confirmation_token, recovery_token, email_change_token_new, email_change)
      values ('00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', u.email,
              extensions.crypt('EmbletCustomer!1', extensions.gen_salt('bf')), now(),
              '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', u.name), now(), now(), '', '', '', '');
      insert into auth.identities (id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
      values (gen_random_uuid(), v_id::text, v_id, jsonb_build_object('sub', v_id::text, 'email', u.email, 'email_verified', true),
              'email', now(), now(), now());
    end if;
    insert into public.profiles(id, email, full_name, role) values (v_id, u.email, u.name, 'customer')
    on conflict (id) do update set full_name = excluded.full_name;
    if exists (select 1 from public.customers where user_id = v_id) then
      update public.customers set name = u.name, contact_name = u.name, email = u.email, phone = u.phone,
             address = u.address, city = u.city, customer_type = 'retail', terms_days = 0
       where user_id = v_id;
    else
      insert into public.customers(user_id, name, customer_type, contact_name, email, phone, address, city, terms_days)
      values (v_id, u.name, 'retail', u.name, u.email, u.phone, u.address, u.city, 0);
    end if;
  end loop;
end $$;

select c.name, c.email, c.customer_type, p.role from public.customers c join public.profiles p on p.id = c.user_id
 where c.email in ('drwright@emblet.test', 'eli.hansen@emblet.test');
