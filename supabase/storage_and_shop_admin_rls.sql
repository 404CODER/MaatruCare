-- ============================================================================
-- MaatruCare — Zero-Service-Role Storage RLS & Shop Admin Allowlist Migration
-- Project ID: emqahlepfmupggdsgzao
--
-- Run this SQL manually in the Supabase Dashboard -> SQL Editor:
-- https://supabase.com/dashboard/project/emqahlepfmupggdsgzao/sql/new
--
-- What this migration configures:
--   1. public.shop_admins allowlist table (RLS enabled, self-SELECT only,
--      ZERO client INSERT/UPDATE/DELETE policies or grants).
--   2. Hardened RLS on shop_categories, shop_products (public read, allowlisted
--      shop-admin write only), and shop_wishlist_items (owner-only).
--   3. Storage RLS policies on storage.objects for:
--        - ultrasound-reports (PRIVATE, 15 MB) — strict owner-only access
--        - community-images   (PUBLIC,   5 MB) — owner-folder upload/delete
--        - shop-images        (PUBLIC,   5 MB) — shop_admins-only upload/update/delete
--
-- Notes:
--   - Works 100% with authenticated user JWTs (no SUPABASE_SERVICE_ROLE_KEY or
--     SHOP_ADMIN_PASSCODE required on the backend server).
--   - Does NOT rely on user-editable auth.users.user_metadata.
--   - Does NOT run ALTER TABLE storage.objects (RLS is already enabled by Supabase
--     and running ALTER TABLE there throws 42501: must be owner of table objects).
-- ============================================================================


-- ============================================================================
-- 1. Shop Admin Allowlist Table (public.shop_admins)
--    Only manually inserted Supabase Auth UUIDs (via SQL Editor / Dashboard)
--    can become Catalogue Managers.
-- ============================================================================

create table if not exists public.shop_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  note text,
  created_at timestamptz not null default now()
);

-- Explicitly override any default table privileges from initial schema setup
revoke all on table public.shop_admins from public, anon, authenticated;
grant select on table public.shop_admins to authenticated;
grant all on table public.shop_admins to service_role;

alter table public.shop_admins enable row level security;

-- Authenticated users may ONLY check whether their OWN auth.uid() is allowlisted.
-- This also enables EXISTS(...) checks in shop table & Storage RLS policies
-- without exposing other admin UUIDs or using SECURITY DEFINER.
drop policy if exists "shop_admins_self_select" on public.shop_admins;
create policy "shop_admins_self_select"
  on public.shop_admins
  for select
  to authenticated
  using (user_id = (select auth.uid()));

-- Intentionally NO INSERT, UPDATE, or DELETE policies for anon or authenticated.
-- Ordinary patients and ASHA users cannot add, edit, or remove admins.


-- ============================================================================
-- 2. Tighten RLS on Shop Catalog & Wishlist Tables
--    - shop_categories & shop_products: public read, shop_admins write only
--    - shop_wishlist_items: authenticated owner-only read/write
-- ============================================================================

-- Remove anonymous write grants while keeping public catalog SELECT
revoke insert, update, delete, truncate on table public.shop_categories from anon;
revoke insert, update, delete, truncate on table public.shop_products from anon;
revoke all on table public.shop_wishlist_items from anon;

grant select on table public.shop_categories to anon, authenticated;
grant insert, update, delete on table public.shop_categories to authenticated;

grant select on table public.shop_products to anon, authenticated;
grant insert, update, delete on table public.shop_products to authenticated;

grant select, insert, update, delete on table public.shop_wishlist_items to authenticated;

-- 2a. shop_categories
alter table public.shop_categories enable row level security;
drop policy if exists "mhc_shop_categories_backend_access" on public.shop_categories;
drop policy if exists "shop_categories_public_select" on public.shop_categories;
drop policy if exists "shop_categories_admin_insert" on public.shop_categories;
drop policy if exists "shop_categories_admin_update" on public.shop_categories;
drop policy if exists "shop_categories_admin_delete" on public.shop_categories;

create policy "shop_categories_public_select"
  on public.shop_categories
  for select
  to anon, authenticated
  using (true);

create policy "shop_categories_admin_insert"
  on public.shop_categories
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.shop_admins a
      where a.user_id = (select auth.uid())
    )
  );

create policy "shop_categories_admin_update"
  on public.shop_categories
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.shop_admins a
      where a.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.shop_admins a
      where a.user_id = (select auth.uid())
    )
  );

create policy "shop_categories_admin_delete"
  on public.shop_categories
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.shop_admins a
      where a.user_id = (select auth.uid())
    )
  );

-- 2b. shop_products
alter table public.shop_products enable row level security;
drop policy if exists "mhc_shop_products_backend_access" on public.shop_products;
drop policy if exists "shop_products_public_select" on public.shop_products;
drop policy if exists "shop_products_admin_insert" on public.shop_products;
drop policy if exists "shop_products_admin_update" on public.shop_products;
drop policy if exists "shop_products_admin_delete" on public.shop_products;

create policy "shop_products_public_select"
  on public.shop_products
  for select
  to anon, authenticated
  using (true);

create policy "shop_products_admin_insert"
  on public.shop_products
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.shop_admins a
      where a.user_id = (select auth.uid())
    )
  );

create policy "shop_products_admin_update"
  on public.shop_products
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.shop_admins a
      where a.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.shop_admins a
      where a.user_id = (select auth.uid())
    )
  );

create policy "shop_products_admin_delete"
  on public.shop_products
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.shop_admins a
      where a.user_id = (select auth.uid())
    )
  );

-- 2c. shop_wishlist_items
alter table public.shop_wishlist_items enable row level security;
drop policy if exists "mhc_shop_wishlist_items_backend_access" on public.shop_wishlist_items;
drop policy if exists "shop_wishlist_owner_select" on public.shop_wishlist_items;
drop policy if exists "shop_wishlist_owner_insert" on public.shop_wishlist_items;
drop policy if exists "shop_wishlist_owner_update" on public.shop_wishlist_items;
drop policy if exists "shop_wishlist_owner_delete" on public.shop_wishlist_items;

create policy "shop_wishlist_owner_select"
  on public.shop_wishlist_items
  for select
  to authenticated
  using (owner_uid = (select auth.uid())::text);

create policy "shop_wishlist_owner_insert"
  on public.shop_wishlist_items
  for insert
  to authenticated
  with check (owner_uid = (select auth.uid())::text);

create policy "shop_wishlist_owner_update"
  on public.shop_wishlist_items
  for update
  to authenticated
  using (owner_uid = (select auth.uid())::text)
  with check (owner_uid = (select auth.uid())::text);

create policy "shop_wishlist_owner_delete"
  on public.shop_wishlist_items
  for delete
  to authenticated
  using (owner_uid = (select auth.uid())::text);


-- ============================================================================
-- 3. Storage RLS: ultrasound-reports (PRIVATE, 15 MB)
--    Allowed paths:
--      drafts/<auth.uid()>/<filename>.<ext>
--      reports/<auth.uid()>/<filename>.<ext>
-- ============================================================================

drop policy if exists "ultrasound_reports_owner_select" on storage.objects;
create policy "ultrasound_reports_owner_select"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'ultrasound-reports'
    and array_length(storage.foldername(name), 1) = 2
    and (storage.foldername(name))[1] in ('drafts', 'reports')
    and (storage.foldername(name))[2] = (select auth.uid())::text
    and name not like '%..%'
    and strpos(name, chr(92)) = 0
  );

drop policy if exists "ultrasound_reports_owner_insert" on storage.objects;
create policy "ultrasound_reports_owner_insert"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'ultrasound-reports'
    and array_length(storage.foldername(name), 1) = 2
    and (storage.foldername(name))[1] in ('drafts', 'reports')
    and (storage.foldername(name))[2] = (select auth.uid())::text
    and lower(storage.extension(name)) in ('pdf', 'jpg', 'jpeg', 'png', 'webp', 'txt')
    and name not like '%..%'
    and strpos(name, chr(92)) = 0
  );

drop policy if exists "ultrasound_reports_owner_update" on storage.objects;
create policy "ultrasound_reports_owner_update"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'ultrasound-reports'
    and array_length(storage.foldername(name), 1) = 2
    and (storage.foldername(name))[1] in ('drafts', 'reports')
    and (storage.foldername(name))[2] = (select auth.uid())::text
    and name not like '%..%'
    and strpos(name, chr(92)) = 0
  )
  with check (
    bucket_id = 'ultrasound-reports'
    and array_length(storage.foldername(name), 1) = 2
    and (storage.foldername(name))[1] in ('drafts', 'reports')
    and (storage.foldername(name))[2] = (select auth.uid())::text
    and lower(storage.extension(name)) in ('pdf', 'jpg', 'jpeg', 'png', 'webp', 'txt')
    and name not like '%..%'
    and strpos(name, chr(92)) = 0
  );

drop policy if exists "ultrasound_reports_owner_delete" on storage.objects;
create policy "ultrasound_reports_owner_delete"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'ultrasound-reports'
    and array_length(storage.foldername(name), 1) = 2
    and (storage.foldername(name))[1] in ('drafts', 'reports')
    and (storage.foldername(name))[2] = (select auth.uid())::text
    and name not like '%..%'
    and strpos(name, chr(92)) = 0
  );


-- ============================================================================
-- 4. Storage RLS: community-images (PUBLIC, 5 MB)
--    Allowed paths:
--      <auth.uid()>/<filename>.<ext>
--
--    Public <img src=".../storage/v1/object/public/community-images/...">
--    works automatically because the bucket is marked public = true, without
--    exposing a bucket-wide SELECT listing of user UUID folders.
-- ============================================================================

drop policy if exists "community_images_owner_select" on storage.objects;
create policy "community_images_owner_select"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'community-images'
    and array_length(storage.foldername(name), 1) = 1
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and name not like '%..%'
    and strpos(name, chr(92)) = 0
  );

drop policy if exists "community_images_owner_insert" on storage.objects;
create policy "community_images_owner_insert"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'community-images'
    and array_length(storage.foldername(name), 1) = 1
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and lower(storage.extension(name)) in ('jpg', 'jpeg', 'png', 'webp')
    and name not like '%..%'
    and strpos(name, chr(92)) = 0
  );

drop policy if exists "community_images_owner_delete" on storage.objects;
create policy "community_images_owner_delete"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'community-images'
    and array_length(storage.foldername(name), 1) = 1
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and name not like '%..%'
    and strpos(name, chr(92)) = 0
  );

-- Intentionally NO UPDATE policy: community post images are immutable once uploaded.


-- ============================================================================
-- 5. Storage RLS: shop-images (PUBLIC, 5 MB)
--    Allowed paths:
--      catalog/<filename>.<ext>
--
--    Restricted strictly to authenticated users whose auth.uid() is manually
--    present in public.shop_admins. Ordinary patient & ASHA users are denied.
--    Public <img src=".../storage/v1/object/public/shop-images/catalog/...">
--    loads automatically because the bucket is marked public = true.
-- ============================================================================

drop policy if exists "shop_images_public_select" on storage.objects;
drop policy if exists "shop_images_admin_select" on storage.objects;
drop policy if exists "shop_images_admin_insert" on storage.objects;
drop policy if exists "shop_images_admin_update" on storage.objects;
drop policy if exists "shop_images_admin_delete" on storage.objects;

create policy "shop_images_admin_select"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'shop-images'
    and array_length(storage.foldername(name), 1) = 1
    and (storage.foldername(name))[1] = 'catalog'
    and name not like '%..%'
    and strpos(name, chr(92)) = 0
    and exists (
      select 1
      from public.shop_admins a
      where a.user_id = (select auth.uid())
    )
  );

create policy "shop_images_admin_insert"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'shop-images'
    and array_length(storage.foldername(name), 1) = 1
    and (storage.foldername(name))[1] = 'catalog'
    and lower(storage.extension(name)) in ('jpg', 'jpeg', 'png', 'webp')
    and name not like '%..%'
    and strpos(name, chr(92)) = 0
    and exists (
      select 1
      from public.shop_admins a
      where a.user_id = (select auth.uid())
    )
  );

create policy "shop_images_admin_update"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'shop-images'
    and array_length(storage.foldername(name), 1) = 1
    and (storage.foldername(name))[1] = 'catalog'
    and name not like '%..%'
    and strpos(name, chr(92)) = 0
    and exists (
      select 1
      from public.shop_admins a
      where a.user_id = (select auth.uid())
    )
  )
  with check (
    bucket_id = 'shop-images'
    and array_length(storage.foldername(name), 1) = 1
    and (storage.foldername(name))[1] = 'catalog'
    and lower(storage.extension(name)) in ('jpg', 'jpeg', 'png', 'webp')
    and name not like '%..%'
    and strpos(name, chr(92)) = 0
    and exists (
      select 1
      from public.shop_admins a
      where a.user_id = (select auth.uid())
    )
  );

create policy "shop_images_admin_delete"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'shop-images'
    and array_length(storage.foldername(name), 1) = 1
    and (storage.foldername(name))[1] = 'catalog'
    and name not like '%..%'
    and strpos(name, chr(92)) = 0
    and exists (
      select 1
      from public.shop_admins a
      where a.user_id = (select auth.uid())
    )
  );


-- ============================================================================
-- 6. Granting Shop Admin Access (Run Manually With Your Real Auth UUID)
--    Find your UUID in Supabase Dashboard -> Authentication -> Users, OR
--    sign in to MaatruCare and copy your Account ID from the Catalogue Manager.
-- ============================================================================
--
-- insert into public.shop_admins (user_id, note)
-- values ('00000000-0000-0000-0000-000000000000', 'Primary MaatruCare catalogue admin')
-- on conflict (user_id) do nothing;
--
-- To revoke immediately:
-- delete from public.shop_admins where user_id = '00000000-0000-0000-0000-000000000000';
--
-- Optional read-only verification queries:
-- select id, name, public, file_size_limit, allowed_mime_types
-- from storage.buckets
-- where id in ('ultrasound-reports', 'community-images', 'shop-images')
-- order by id;
--
-- select schemaname, tablename, policyname, cmd, roles
-- from pg_policies
-- where (schemaname = 'storage' and tablename = 'objects')
--    or (schemaname = 'public' and tablename in ('shop_admins', 'shop_categories', 'shop_products', 'shop_wishlist_items'))
-- order by schemaname, tablename, policyname;
