CREATE TABLE public.kinguin_settings (id integer PRIMARY KEY DEFAULT 1 CHECK(id=1), exchange_rate numeric NOT NULL DEFAULT 0 CHECK(exchange_rate>=0 AND exchange_rate<=1000), profit_mode text NOT NULL DEFAULT 'percent' CHECK(profit_mode IN ('percent','fixed')), profit_value numeric NOT NULL DEFAULT 0 CHECK(profit_value>=0 AND profit_value<=100000), environment text NOT NULL DEFAULT 'production' CHECK(environment IN ('production','sandbox')), auto_order boolean NOT NULL DEFAULT false, updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT,UPDATE ON public.kinguin_settings TO authenticated; GRANT ALL ON public.kinguin_settings TO service_role;
ALTER TABLE public.kinguin_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read Kinguin settings" ON public.kinguin_settings FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "Admins update Kinguin settings" ON public.kinguin_settings FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()),'admin'))) WITH CHECK ((select public.has_role((select auth.uid()),'admin')));
INSERT INTO public.kinguin_settings(id) VALUES(1);
CREATE TABLE public.kinguin_products(product_id uuid PRIMARY KEY REFERENCES public.products(id) ON DELETE CASCADE, kinguin_product_id text NOT NULL, kinguin_id integer NOT NULL, cost_eur numeric NOT NULL CHECK(cost_eur>=0), region text NOT NULL, environment text NOT NULL CHECK(environment IN ('production','sandbox')), supplier_stock integer NOT NULL DEFAULT 0 CHECK(supplier_stock>=0), synced_at timestamptz NOT NULL DEFAULT now(), UNIQUE(environment,kinguin_product_id));
GRANT SELECT ON public.kinguin_products TO authenticated; GRANT ALL ON public.kinguin_products TO service_role;
ALTER TABLE public.kinguin_products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read Kinguin products" ON public.kinguin_products FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()),'admin')));
ALTER TABLE public.orders ADD COLUMN status text NOT NULL DEFAULT 'completed' CHECK(status IN ('pending_payment','paid','processing','completed','attention','refunded','rejected')), ADD COLUMN payment_method text NOT NULL DEFAULT 'wallet' CHECK(payment_method IN ('wallet','slip')), ADD COLUMN slip_path text, ADD COLUMN purchase_request_id uuid;
CREATE UNIQUE INDEX orders_purchase_request_uidx ON public.orders(user_id,purchase_request_id) WHERE purchase_request_id IS NOT NULL;
CREATE TABLE public.kinguin_orders(order_id uuid PRIMARY KEY REFERENCES public.orders(id) ON DELETE CASCADE, supplier_product_id text NOT NULL, environment text NOT NULL, supplier_order_id text UNIQUE, attempted_at timestamptz, cost_eur numeric NOT NULL, exchange_rate numeric NOT NULL, error_message text, updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.kinguin_orders TO authenticated; GRANT ALL ON public.kinguin_orders TO service_role;
ALTER TABLE public.kinguin_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read Kinguin orders" ON public.kinguin_orders FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()),'admin')));
CREATE OR REPLACE FUNCTION public.reserve_kinguin_order(_product_id uuid,_request_id uuid,_expected_price numeric,_payment_method text,_slip_path text DEFAULT NULL) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE u uuid:=auth.uid(); p record; k record; s record; b numeric; o uuid;
BEGIN
IF u IS NULL THEN RAISE EXCEPTION 'NOT_AUTHENTICATED'; END IF;
PERFORM 1 FROM public.profiles WHERE id=u FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'PROFILE_NOT_FOUND'; END IF;
SELECT id INTO o FROM public.orders WHERE user_id=u AND purchase_request_id=_request_id;
IF FOUND THEN RETURN o; END IF;
SELECT * INTO p FROM public.products WHERE id=_product_id AND is_active FOR SHARE;
IF NOT FOUND THEN RAISE EXCEPTION 'PRODUCT_NOT_FOUND'; END IF;
SELECT * INTO k FROM public.kinguin_products WHERE product_id=_product_id;
IF NOT FOUND THEN RAISE EXCEPTION 'NOT_KINGUIN_PRODUCT'; END IF;
SELECT * INTO s FROM public.kinguin_settings WHERE id=1;
IF NOT s.auto_order OR s.exchange_rate<=0 OR k.environment<>s.environment THEN RAISE EXCEPTION 'KINGUIN_ORDER_DISABLED'; END IF;
IF k.supplier_stock<1 OR k.synced_at<now()-interval '24 hours' THEN RAISE EXCEPTION 'OUT_OF_STOCK'; END IF;
IF p.price<>_expected_price THEN RAISE EXCEPTION 'PRICE_CHANGED'; END IF;
IF _payment_method='wallet' THEN
SELECT balance INTO b FROM public.profiles WHERE id=u;
IF b<p.price THEN RAISE EXCEPTION 'INSUFFICIENT_BALANCE'; END IF;
UPDATE public.profiles SET balance=balance-p.price WHERE id=u;
ELSIF _payment_method='slip' THEN
IF _slip_path IS NULL OR split_part(_slip_path,'/',1)<>u::text OR NOT EXISTS(SELECT 1 FROM storage.objects WHERE bucket_id='slips' AND name=_slip_path) THEN RAISE EXCEPTION 'INVALID_SLIP'; END IF;
ELSE RAISE EXCEPTION 'INVALID_PAYMENT'; END IF;
INSERT INTO public.orders(user_id,product_id,product_title,category,price,delivered_content,status,payment_method,slip_path,purchase_request_id) VALUES(u,p.id,p.title,p.category,p.price,'',CASE WHEN _payment_method='wallet' THEN 'paid' ELSE 'pending_payment' END,_payment_method,_slip_path,_request_id) RETURNING id INTO o;
INSERT INTO public.kinguin_orders(order_id,supplier_product_id,environment,cost_eur,exchange_rate) VALUES(o,k.kinguin_product_id,k.environment,k.cost_eur,s.exchange_rate);
RETURN o;
END $$;
REVOKE ALL ON FUNCTION public.reserve_kinguin_order(uuid,uuid,numeric,text,text) FROM public,anon; GRANT EXECUTE ON FUNCTION public.reserve_kinguin_order(uuid,uuid,numeric,text,text) TO authenticated;
CREATE OR REPLACE FUNCTION public.claim_kinguin_order(_order_id uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
PERFORM 1 FROM public.orders WHERE id=_order_id AND status='paid' FOR UPDATE;
IF NOT FOUND THEN RETURN false; END IF;
UPDATE public.kinguin_orders SET attempted_at=now(),updated_at=now() WHERE order_id=_order_id AND attempted_at IS NULL;
IF NOT FOUND THEN RETURN false; END IF;
UPDATE public.orders SET status='processing' WHERE id=_order_id;
RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.claim_kinguin_order(uuid) FROM public,anon,authenticated; GRANT EXECUTE ON FUNCTION public.claim_kinguin_order(uuid) TO service_role;
CREATE OR REPLACE FUNCTION public.complete_kinguin_order(_order_id uuid,_supplier_order_id text,_key text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
IF length(trim(_key))=0 THEN RAISE EXCEPTION 'EMPTY_KEY'; END IF;
PERFORM 1 FROM public.kinguin_orders WHERE order_id=_order_id AND supplier_order_id=_supplier_order_id FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'ORDER_MISMATCH'; END IF;
UPDATE public.orders SET delivered_content=_key,status='completed',delivery_updated_at=now() WHERE id=_order_id AND status IN ('processing','attention');
END $$;
REVOKE ALL ON FUNCTION public.complete_kinguin_order(uuid,text,text) FROM public,anon,authenticated; GRANT EXECUTE ON FUNCTION public.complete_kinguin_order(uuid,text,text) TO service_role;
CREATE OR REPLACE FUNCTION public.refund_kinguin_order(_order_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE o record; BEGIN
SELECT * INTO o FROM public.orders WHERE id=_order_id AND status='paid' FOR UPDATE;
IF NOT FOUND OR EXISTS(SELECT 1 FROM public.kinguin_orders WHERE order_id=_order_id AND attempted_at IS NOT NULL) THEN RAISE EXCEPTION 'CANNOT_REFUND_ATTEMPTED_ORDER'; END IF;
IF o.payment_method='wallet' THEN UPDATE public.profiles SET balance=balance+o.price WHERE id=o.user_id; UPDATE public.orders SET status='refunded' WHERE id=o.id; ELSE UPDATE public.orders SET status='attention' WHERE id=o.id; END IF;
END $$;
REVOKE ALL ON FUNCTION public.refund_kinguin_order(uuid) FROM public,anon,authenticated; GRANT EXECUTE ON FUNCTION public.refund_kinguin_order(uuid) TO service_role;
CREATE OR REPLACE FUNCTION public.product_stats() RETURNS TABLE(product_id uuid,available integer,sold integer) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
SELECT p.id,CASE WHEN kp.product_id IS NOT NULL THEN CASE WHEN ks.auto_order AND ks.exchange_rate>0 AND kp.environment=ks.environment AND kp.synced_at>now()-interval '24 hours' THEN kp.supplier_stock ELSE 0 END ELSE (SELECT count(*)::int FROM public.product_keys k WHERE k.product_id=p.id AND k.status='available') END,
CASE WHEN kp.product_id IS NOT NULL THEN (SELECT count(*)::int FROM public.orders o WHERE o.product_id=p.id AND o.status='completed') ELSE (SELECT count(*)::int FROM public.product_keys k WHERE k.product_id=p.id AND k.status='sold') END FROM public.products p LEFT JOIN public.kinguin_products kp ON kp.product_id=p.id LEFT JOIN public.kinguin_settings ks ON ks.id=1 WHERE p.is_active OR (auth.uid() IS NOT NULL AND public.has_role(auth.uid(),'admin')) $$;
CREATE OR REPLACE FUNCTION public.admin_sales_summary(_from timestamptz,_to timestamptz) RETURNS TABLE(order_count bigint,revenue numeric,product_title text,quantity bigint,product_revenue numeric) LANGUAGE plpgsql STABLE SET search_path=public AS $$ BEGIN IF NOT (select public.has_role((select auth.uid()),'admin')) THEN RAISE EXCEPTION 'FORBIDDEN'; END IF; RETURN QUERY WITH filtered AS (SELECT o.product_title,o.price FROM public.orders o WHERE o.created_at>=_from AND o.created_at<_to AND o.status='completed'), totals AS (SELECT count(*) AS n,coalesce(sum(f.price),0) AS total FROM filtered f) SELECT t.n,t.total,g.product_title,g.quantity,g.product_revenue FROM totals t LEFT JOIN (SELECT f.product_title,count(*) AS quantity,sum(f.price) AS product_revenue FROM filtered f GROUP BY f.product_title) g ON true ORDER BY g.product_revenue DESC NULLS LAST; END $$;
ALTER POLICY "Buyers submit reviews" ON public.reviews WITH CHECK(user_id=auth.uid() AND EXISTS(SELECT 1 FROM public.orders o WHERE o.id=reviews.order_id AND o.user_id=auth.uid() AND o.status='completed' AND (reviews.scope='store' OR o.product_id IS NOT NULL)));