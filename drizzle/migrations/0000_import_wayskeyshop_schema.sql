CREATE TYPE public.app_role AS ENUM ('admin', 'user');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE POLICY "Users read own roles" ON public.user_roles FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

CREATE TABLE public.admin_emails (email text PRIMARY KEY);
GRANT ALL ON public.admin_emails TO service_role;
ALTER TABLE public.admin_emails ENABLE ROW LEVEL SECURITY;
INSERT INTO public.admin_emails (email) VALUES ('njtrat@gmail.com');

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  balance numeric(12,2) NOT NULL DEFAULT 0 CHECK (balance >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users and admins read profiles" ON public.profiles FOR SELECT TO authenticated
  USING (id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, email) VALUES (NEW.id, NEW.email) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user') ON CONFLICT DO NOTHING;
  RETURN NEW;
END $$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TABLE public.categories (id text PRIMARY KEY DEFAULT gen_random_uuid()::text, label text NOT NULL, card_label text NOT NULL DEFAULT '', description text NOT NULL DEFAULT '', group_title text NOT NULL DEFAULT 'เกม', is_active boolean NOT NULL DEFAULT true, sort_order integer NOT NULL DEFAULT 0);
GRANT SELECT ON public.categories TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.categories TO authenticated;
GRANT ALL ON public.categories TO service_role;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public reads active categories" ON public.categories FOR SELECT TO anon USING(is_active);
CREATE POLICY "Members and admins read categories" ON public.categories FOR SELECT TO authenticated USING(is_active OR (select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "Admins add categories" ON public.categories FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins update categories" ON public.categories FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins delete categories" ON public.categories FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
INSERT INTO public.categories(id,label,card_label,description,group_title,sort_order) VALUES ('steam-cdkey','Steam CD-Key','Steam CD-Key','คีย์แท้ ผูกบัญชีถาวร','เกม Steam',0),('steam-offline','Steam Offline','Steam Offline','เล่นออฟไลน์ ราคาประหยัด','เกม Steam',1),('steam-account','บัญชี Steam มือ 1','Steam Account','บัญชีใหม่ เปลี่ยนข้อมูลได้','เกม Steam',2),('windows-key','Key Windows แท้','Windows Key','ลิขสิทธิ์แท้ ใช้งานถาวร','ซอฟต์แวร์และบัตรเติมเงิน',3),('topup-card','บัตรเติมเงิน','Top-up Card','Steam Wallet & อื่นๆ','ซอฟต์แวร์และบัตรเติมเงิน',4);

CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  category text NOT NULL REFERENCES public.categories(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  price numeric(12,2) NOT NULL CHECK (price >= 0),
  original_price numeric(12,2) NOT NULL CHECK (original_price >= 0),
  cover_url text,
  description text NOT NULL DEFAULT '',
  thai_mod_info text,
  is_active boolean NOT NULL DEFAULT true,
  steam_app_id text,
  product_type text NOT NULL DEFAULT 'steam_key' CHECK (product_type IN ('steam_key', 'steam_offline')),
  play_instructions text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.products TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone views active products" ON public.products FOR SELECT TO anon USING (is_active);
CREATE POLICY "Members view active, admins all products" ON public.products FOR SELECT TO authenticated
  USING (is_active OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins insert products" ON public.products FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins update products" ON public.products FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins delete products" ON public.products FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;
CREATE TRIGGER products_touch BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE public.product_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  content text NOT NULL,
  status text NOT NULL DEFAULT 'available' CHECK (status IN ('available','sold')),
  sold_to uuid,
  sold_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX product_keys_product_status_idx ON public.product_keys (product_id, status);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_keys TO authenticated;
GRANT ALL ON public.product_keys TO service_role;
ALTER TABLE public.product_keys ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage keys" ON public.product_keys FOR ALL TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  product_key_id uuid REFERENCES public.product_keys(id) ON DELETE SET NULL,
  product_title text NOT NULL,
  category text NOT NULL,
  price numeric(12,2) NOT NULL,
  delivered_content text NOT NULL,
  delivery_updated_at timestamptz,
  delivery_updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX orders_user_idx ON public.orders (user_id, created_at DESC);
CREATE INDEX orders_created_idx ON public.orders (created_at);
GRANT SELECT ON public.orders TO authenticated;
GRANT ALL ON public.orders TO service_role;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users and admins read orders" ON public.orders FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));

CREATE TABLE public.topup_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  amount numeric(12,2) NOT NULL CHECK (amount >= 10 AND amount <= 100000),
  method text NOT NULL CHECK (method IN ('promptpay','truemoney')),
  slip_path text,
  reference text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  admin_note text,
  reviewed_at timestamptz,
  reviewed_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (slip_path IS NOT NULL OR (reference IS NOT NULL AND length(trim(reference)) > 0)),
  CONSTRAINT topup_requests_no_self_approval CHECK (status <> 'approved' OR (reviewed_by IS NOT NULL AND reviewed_by <> user_id))
);
CREATE INDEX topup_user_idx ON public.topup_requests (user_id, created_at DESC);
CREATE INDEX topup_status_idx ON public.topup_requests (status, created_at);
GRANT SELECT, INSERT ON public.topup_requests TO authenticated;
GRANT ALL ON public.topup_requests TO service_role;
ALTER TABLE public.topup_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users and admins read topups" ON public.topup_requests FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Users create pending topups" ON public.topup_requests FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (select auth.uid()) AND status = 'pending' AND reviewed_at IS NULL
    AND reviewed_by IS NULL AND admin_note IS NULL
    AND (slip_path IS NULL OR slip_path LIKE (select auth.uid())::text || '/%')
  );

CREATE TABLE public.product_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  image_path text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX product_images_product_order_idx ON public.product_images (product_id, sort_order, created_at);
GRANT SELECT ON public.product_images TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_images TO authenticated;
GRANT ALL ON public.product_images TO service_role;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public reads images of active products" ON public.product_images FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.is_active));
CREATE POLICY "Admins manage product images" ON public.product_images FOR ALL TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

CREATE TABLE public.product_videos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'วิดีโอตัวอย่างเกม',
  video_url text NOT NULL,
  thumbnail_url text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX product_videos_product_order_idx ON public.product_videos (product_id, sort_order, created_at);
GRANT SELECT ON public.product_videos TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_videos TO authenticated;
GRANT ALL ON public.product_videos TO service_role;
ALTER TABLE public.product_videos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visitors read active product videos" ON public.product_videos FOR SELECT TO anon
  USING (EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_videos.product_id AND p.is_active));
CREATE POLICY "Read active product videos or admin" ON public.product_videos FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.is_active) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins add product videos" ON public.product_videos FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins update product videos" ON public.product_videos FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins delete product videos" ON public.product_videos FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE TABLE public.wallet_adjustments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  admin_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  amount numeric(12,2) NOT NULL CHECK (amount <> 0),
  balance_before numeric(12,2) NOT NULL,
  balance_after numeric(12,2) NOT NULL CHECK (balance_after >= 0),
  note text NOT NULL CHECK (length(trim(note)) > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX wallet_adjustments_user_created_idx ON public.wallet_adjustments (user_id, created_at DESC);
GRANT SELECT ON public.wallet_adjustments TO authenticated;
GRANT ALL ON public.wallet_adjustments TO service_role;
ALTER TABLE public.wallet_adjustments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read wallet adjustments" ON public.wallet_adjustments FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE TABLE public.store_banner (id integer PRIMARY KEY DEFAULT 1 CHECK (id=1), title text NOT NULL DEFAULT 'ร้านเกม & คีย์ซอฟต์แวร์', subtitle text NOT NULL DEFAULT 'อัตโนมัติ 24 ชั่วโมง', description text NOT NULL DEFAULT 'Steam Key, เกมออฟไลน์, บัญชี Steam และ Key Windows แท้ ราคาถูกสุดคุ้ม ชำระเงินแล้วรับสินค้าทันทีผ่านระบบอัตโนมัติ ไม่ต้องรอแอดมิน', image_path text);
GRANT SELECT ON public.store_banner TO anon;
GRANT SELECT, UPDATE ON public.store_banner TO authenticated;
GRANT ALL ON public.store_banner TO service_role;
ALTER TABLE public.store_banner ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read store banner" ON public.store_banner FOR SELECT TO anon, authenticated USING (id = 1);
CREATE POLICY "Admins update banner" ON public.store_banner FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
INSERT INTO public.store_banner(id) VALUES(1);

CREATE TABLE public.store_contact (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  line_text text NOT NULL DEFAULT '@wayskeyshop',
  line_url text NOT NULL DEFAULT 'https://line.me/R/ti/p/@wayskeyshop',
  email text NOT NULL DEFAULT 'support@wayskeyshop.com',
  facebook_text text NOT NULL DEFAULT 'WaysKeyShop Official',
  facebook_url text NOT NULL DEFAULT '',
  hours text NOT NULL DEFAULT 'ระบบอัตโนมัติ 24 ชม. · แอดมินออนไลน์ 10:00–24:00 น.',
  show_line boolean NOT NULL DEFAULT true,
  show_email boolean NOT NULL DEFAULT true,
  show_facebook boolean NOT NULL DEFAULT true,
  show_hours boolean NOT NULL DEFAULT true
);
GRANT SELECT ON public.store_contact TO anon, authenticated;
GRANT UPDATE ON public.store_contact TO authenticated;
GRANT ALL ON public.store_contact TO service_role;
ALTER TABLE public.store_contact ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read store contact" ON public.store_contact FOR SELECT TO anon, authenticated USING (id = 1);
CREATE POLICY "Admins update store contact" ON public.store_contact FOR UPDATE TO authenticated
  USING (id = 1 AND (select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK (id = 1 AND (select public.has_role((select auth.uid()), 'admin')));
INSERT INTO public.store_contact (id) VALUES (1);

CREATE OR REPLACE FUNCTION public.product_stats()
RETURNS TABLE (product_id uuid, available integer, sold integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.id,
    (SELECT count(*)::int FROM public.product_keys k WHERE k.product_id = p.id AND k.status = 'available'),
    (SELECT count(*)::int FROM public.product_keys k WHERE k.product_id = p.id AND k.status = 'sold')
  FROM public.products p WHERE p.is_active OR public.has_role(auth.uid(),'admin')
$$;
GRANT EXECUTE ON FUNCTION public.product_stats() TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.purchase_product(_product_id uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_product record;
  v_balance numeric;
  v_key record;
  v_order uuid;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'NOT_AUTHENTICATED'; END IF;
  SELECT id, title, category, price INTO v_product FROM public.products WHERE id = _product_id AND is_active;
  IF NOT FOUND THEN RAISE EXCEPTION 'PRODUCT_NOT_FOUND'; END IF;
  SELECT balance INTO v_balance FROM public.profiles WHERE id = v_uid FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'PROFILE_NOT_FOUND'; END IF;
  IF v_balance < v_product.price THEN RAISE EXCEPTION 'INSUFFICIENT_BALANCE'; END IF;
  SELECT id, content INTO v_key FROM public.product_keys
    WHERE product_id = _product_id AND status = 'available'
    ORDER BY created_at, id LIMIT 1 FOR UPDATE SKIP LOCKED;
  IF NOT FOUND THEN RAISE EXCEPTION 'OUT_OF_STOCK'; END IF;
  UPDATE public.product_keys SET status = 'sold', sold_to = v_uid, sold_at = now() WHERE id = v_key.id;
  UPDATE public.profiles SET balance = balance - v_product.price WHERE id = v_uid;
  INSERT INTO public.orders (user_id, product_id, product_key_id, product_title, category, price, delivered_content)
  VALUES (v_uid, v_product.id, v_key.id, v_product.title, v_product.category, v_product.price, v_key.content)
  RETURNING id INTO v_order;
  RETURN v_order;
END $$;
REVOKE EXECUTE ON FUNCTION public.purchase_product(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.purchase_product(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.approve_topup(_request_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_req record;
BEGIN
  IF v_uid IS NULL OR NOT public.has_role(v_uid, 'admin') THEN RAISE EXCEPTION 'FORBIDDEN'; END IF;
  SELECT user_id, amount, status INTO v_req FROM public.topup_requests WHERE id = _request_id FOR UPDATE;
  IF NOT FOUND OR v_req.status <> 'pending' THEN RAISE EXCEPTION 'NOT_PENDING'; END IF;
  IF v_req.user_id = v_uid THEN RAISE EXCEPTION 'SELF_APPROVAL_FORBIDDEN'; END IF;
  UPDATE public.topup_requests SET status = 'approved', reviewed_at = now(), reviewed_by = v_uid
    WHERE id = _request_id AND status = 'pending' AND user_id <> v_uid;
  IF NOT FOUND THEN RAISE EXCEPTION 'NOT_PENDING'; END IF;
  UPDATE public.profiles SET balance = balance + v_req.amount WHERE id = v_req.user_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.approve_topup(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.approve_topup(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.reject_topup(_request_id uuid, _note text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'FORBIDDEN'; END IF;
  UPDATE public.topup_requests SET status = 'rejected', reviewed_at = now(), reviewed_by = auth.uid(),
    admin_note = NULLIF(trim(_note), '')
    WHERE id = _request_id AND status = 'pending';
  IF NOT FOUND THEN RAISE EXCEPTION 'NOT_PENDING'; END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.reject_topup(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reject_topup(uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_sales_summary(_from timestamptz, _to timestamptz) RETURNS TABLE(order_count bigint, revenue numeric, product_title text, quantity bigint, product_revenue numeric) LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path=public AS $$ BEGIN IF NOT (select public.has_role((select auth.uid()), 'admin')) THEN RAISE EXCEPTION 'FORBIDDEN'; END IF; RETURN QUERY WITH filtered AS (SELECT o.product_title,o.price FROM public.orders o WHERE o.created_at >= _from AND o.created_at < _to), totals AS (SELECT count(*) AS n,coalesce(sum(f.price),0) AS total FROM filtered f) SELECT t.n,t.total,g.product_title,g.quantity,g.product_revenue FROM totals t LEFT JOIN (SELECT f.product_title,count(*) AS quantity,sum(f.price) AS product_revenue FROM filtered f GROUP BY f.product_title) g ON true ORDER BY g.product_revenue DESC NULLS LAST; END $$;
REVOKE ALL ON FUNCTION public.admin_sales_summary(timestamptz,timestamptz) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_sales_summary(timestamptz,timestamptz) TO authenticated,service_role;

CREATE OR REPLACE FUNCTION public.admin_replace_order_delivery(_order_id uuid, _content text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'FORBIDDEN'; END IF;
  IF length(trim(_content)) = 0 OR length(_content) > 10000 THEN RAISE EXCEPTION 'INVALID_DELIVERY_CONTENT'; END IF;
  UPDATE public.orders
  SET delivered_content = trim(_content), delivery_updated_at = now(), delivery_updated_by = auth.uid()
  WHERE id = _order_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'ORDER_NOT_FOUND'; END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.admin_replace_order_delivery(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_replace_order_delivery(uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_adjust_wallet(_user_id uuid, _amount numeric, _note text)
RETURNS numeric LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_before numeric(12,2);
  v_after numeric(12,2);
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'FORBIDDEN'; END IF;
  IF _amount IS NULL OR _amount = 0 OR abs(_amount) > 1000000 THEN RAISE EXCEPTION 'INVALID_WALLET_AMOUNT'; END IF;
  IF length(trim(_note)) = 0 OR length(_note) > 500 THEN RAISE EXCEPTION 'INVALID_WALLET_NOTE'; END IF;
  SELECT balance INTO v_before FROM public.profiles WHERE id = _user_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'PROFILE_NOT_FOUND'; END IF;
  v_after := round((v_before + _amount)::numeric, 2);
  IF v_after < 0 OR v_after > 9999999999.99 THEN RAISE EXCEPTION 'INVALID_WALLET_BALANCE'; END IF;
  UPDATE public.profiles SET balance = v_after WHERE id = _user_id;
  INSERT INTO public.wallet_adjustments (user_id, admin_id, amount, balance_before, balance_after, note)
  VALUES (_user_id, auth.uid(), _amount, v_before, v_after, trim(_note));
  RETURN v_after;
END $$;
REVOKE EXECUTE ON FUNCTION public.admin_adjust_wallet(uuid, numeric, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_adjust_wallet(uuid, numeric, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.assign_verified_owner_admin()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.email_confirmed_at IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.admin_emails a WHERE lower(a.email) = lower(NEW.email)
  ) THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'admin')
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.assign_verified_owner_admin() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER assign_owner_admin_on_signup
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.assign_verified_owner_admin();

CREATE TRIGGER assign_owner_admin_on_confirmation
AFTER UPDATE OF email_confirmed_at, email ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.assign_verified_owner_admin();

CREATE POLICY "Users upload own slips" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'slips' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "Users and admins read slips" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'slips' AND ((storage.foldername(name))[1] = (select auth.uid())::text OR (select public.has_role((select auth.uid()), 'admin'))));
CREATE POLICY "Admins manage covers" ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'covers' AND (select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK (bucket_id = 'covers' AND (select public.has_role((select auth.uid()), 'admin')));

do $$
begin
  if exists (select 1 from pg_policies where roles && array['public', 'anon']::name[] and concat(qual, ' ', with_check) ~ '(^|[^A-Za-z0-9_.]|public\.)has_role\(') then
    raise exception 'a policy that calls has_role still applies to anon';
  end if;
end $$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

WITH seeded AS (
  INSERT INTO public.products (title, category, product_type, price, original_price, cover_url, description, thai_mod_info, created_at) VALUES
  ('Shadow of Eldoria: Ashen Crown','steam-cdkey','steam_key',189,1890,'storage://covers/seed/cover-fantasy.jpg','เกมแอ็กชัน RPG โลกแฟนตาซีมืด ผจญภัยในอาณาจักรที่ล่มสลาย คีย์แท้ ผูกกับบัญชี Steam ของคุณถาวร','มีม็อดภาษาไทยจากชุมชน แปลเมนูและบทสนทนาหลัก ~85%', now() - interval '1 day'),
  ('Neon Runner 2088','steam-offline','steam_offline',59,1590,'storage://covers/seed/cover-cyber.jpg','เกมแอ็กชันไซเบอร์พังก์ในมหานครนีออน เล่นแบบออฟไลน์ผ่านบัญชี Steam ที่ร้านจัดให้',NULL, now() - interval '2 days'),
  ('Horizon Drift Ultimate','steam-cdkey','steam_key',249,1990,'storage://covers/seed/cover-racing.jpg','เกมแข่งรถโลกเปิด พร้อม DLC ครบชุด คีย์แท้ ผูกบัญชีถาวร','รองรับภาษาไทยในตัวเกม (ซับไทยอย่างเป็นทางการ)', now() - interval '3 days'),
  ('Iron Front: Siege Ops','steam-offline','steam_offline',79,1290,'storage://covers/seed/cover-shooter.jpg','เกมยิงแนวทหารยุทธวิธี เล่นโหมดเนื้อเรื่องแบบออฟไลน์',NULL, now() - interval '4 days'),
  ('Starbound Odyssey','steam-cdkey','steam_key',159,1590,'storage://covers/seed/cover-space.jpg','สำรวจกาแล็กซีอันกว้างใหญ่ สร้างยาน เปิดอาณานิคม คีย์แท้ ผูกบัญชีถาวร',NULL, now() - interval '10 days'),
  ('Windows 11 Pro (Retail Key)','windows-key','steam_key',299,8990,'storage://covers/seed/cover-windows.jpg','คีย์ Windows 11 Pro ลิขสิทธิ์แท้ แบบ Retail ใช้งานถาวร ย้ายเครื่องได้',NULL, now() - interval '5 days'),
  ('Ward 13: Silent Halls','steam-offline','steam_offline',49,990,'storage://covers/seed/cover-horror.jpg','เกมสยองขวัญเอาชีวิตรอดในโรงพยาบาลร้าง เล่นออฟไลน์','มีม็อดภาษาไทยแปลครบทั้งเกม (ติดตั้งตามคู่มือที่แนบให้)', now() - interval '12 days'),
  ('Windows 10 Home (Retail Key)','windows-key','steam_key',249,4990,'storage://covers/seed/cover-windows.jpg','คีย์ Windows 10 Home ลิขสิทธิ์แท้ แบบ Retail ใช้งานถาวร',NULL, now() - interval '6 days'),
  ('Neon Runner 2088 Deluxe','steam-cdkey','steam_key',349,2490,'storage://covers/seed/cover-cyber.jpg','Neon Runner 2088 รุ่น Deluxe พร้อม Season Pass คีย์แท้ ผูกบัญชีถาวร',NULL, now() - interval '14 days'),
  ('Shadow of Eldoria (Offline)','steam-offline','steam_offline',69,1890,'storage://covers/seed/cover-fantasy.jpg','Shadow of Eldoria แบบเล่นออฟไลน์ ราคาประหยัด','มีม็อดภาษาไทยจากชุมชน แปลเมนูและบทสนทนาหลัก ~85%', now() - interval '15 days')
  RETURNING id, title
)
INSERT INTO public.product_keys (product_id, content)
SELECT s.id, 'DEMO-' || upper(substr(md5(s.title || n::text), 1, 5)) || '-' || upper(substr(md5(n::text || s.title), 1, 5)) || '-' || upper(substr(md5(s.title || 'x' || n::text), 1, 5))
FROM seeded s CROSS JOIN generate_series(1, 3) AS n;