CREATE OR REPLACE FUNCTION sitefindr.confirm_order_paid(p_razorpay_order_id text, p_razorpay_payment_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'sitefindr', 'public', 'extensions'
AS $function$
DECLARE
  v_order record;
  v_expected_count integer;
  v_lockable_count integer;
BEGIN
  SELECT order_id, status, lock_days
    INTO v_order
    FROM sitefindr.orders
   WHERE razorpay_order_id = p_razorpay_order_id
     FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('found', false);
  END IF;

  IF v_order.status::text = 'paid' THEN
    RETURN jsonb_build_object(
      'found', true,
      'already_paid', true,
      'order_id', v_order.order_id
    );
  END IF;

  SELECT count(*)
    INTO v_expected_count
    FROM sitefindr.order_sites
   WHERE order_id = v_order.order_id;

  SELECT count(*)
    INTO v_lockable_count
    FROM sitefindr.order_sites os
    JOIN sitefindr.site_data s ON s.site_id = os.site_id
   WHERE os.order_id = v_order.order_id
     AND (
       (s.availability::text = 'held' AND s.reserved_order_id = v_order.order_id)
       OR s.availability::text = 'available'
       OR (s.availability::text = 'held' AND s.reserved_until < now())
     );

  IF v_expected_count > 0 AND v_lockable_count = v_expected_count THEN
    UPDATE sitefindr.site_data
       SET availability = 'locked',
           reserved_until = now() + make_interval(days => COALESCE(v_order.lock_days, 15)),
           reserved_order_id = v_order.order_id
     WHERE site_id IN (
       SELECT site_id
         FROM sitefindr.order_sites
        WHERE order_id = v_order.order_id
     );

    UPDATE sitefindr.order_sites
       SET status = 'active'::sitefindr.allocation_status
     WHERE order_id = v_order.order_id;

    UPDATE sitefindr.orders
       SET status = 'paid',
           razorpay_payment_id = p_razorpay_payment_id,
           paid_at = COALESCE(paid_at, now())
     WHERE order_id = v_order.order_id;

    RETURN jsonb_build_object(
      'found', true,
      'already_paid', false,
      'order_id', v_order.order_id,
      'needs_manual_reconcile', false
    );
  ELSE
    UPDATE sitefindr.orders
       SET status = 'paid',
           razorpay_payment_id = p_razorpay_payment_id,
           paid_at = COALESCE(paid_at, now())
     WHERE order_id = v_order.order_id;

    RETURN jsonb_build_object(
      'found', true,
      'already_paid', false,
      'order_id', v_order.order_id,
      'needs_manual_reconcile', true
    );
  END IF;
END;
$function$
;

CREATE OR REPLACE FUNCTION sitefindr.create_checkout_order(p_order_ref text, p_email text, p_whatsapp text, p_pincode text, p_plan text, p_max_sites integer, p_radius_m integer, p_lock_days integer, p_base_paise integer, p_gst_paise integer, p_gstin text DEFAULT NULL::text, p_billing_state text DEFAULT NULL::text, p_whatsapp_opt_in boolean DEFAULT false, p_lat double precision DEFAULT NULL::double precision, p_lng double precision DEFAULT NULL::double precision)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'sitefindr', 'public', 'extensions'
AS $function$
DECLARE
  v_pin record;
  v_user_id integer;
  v_order_id integer;
  v_email text := lower(trim(p_email));
  v_whatsapp text := trim(p_whatsapp);
  v_plan text := lower(trim(p_plan));
  v_effective_max_sites integer;
  v_effective_lock_days integer;
  v_target_lat double precision;
  v_target_lng double precision;
  v_snapped_pt geometry(Point, 4326);
  v_max_drag_m constant double precision := 2500.0;
  v_claimed_count integer := 0;
  r record;
BEGIN
  IF v_plan NOT IN ('trial', 'basic', 'advanced', 'super') THEN
    RAISE EXCEPTION 'INVALID_PLAN';
  END IF;

  -- 1. Validate live pincode
  SELECT pincode, centre, is_live
    INTO v_pin
    FROM sitefindr.pincodes
   WHERE pincode = p_pincode;

  IF NOT FOUND OR NOT v_pin.is_live THEN
    RAISE EXCEPTION 'PIN_NOT_LIVE';
  END IF;

  -- 2. Trial-specific guards (1 site, 15-day lock, once per email & once per WhatsApp)
  IF v_plan = 'trial' THEN
    v_effective_max_sites := 1;
    v_effective_lock_days := 15;

    PERFORM pg_advisory_xact_lock(hashtext('sitefindr_trial_email:' || v_email));
    PERFORM pg_advisory_xact_lock(hashtext('sitefindr_trial_wa:' || v_whatsapp));

    IF EXISTS (
      SELECT 1
        FROM sitefindr.orders
       WHERE plan = 'trial'
         AND status IN ('paid', 'delivered')
         AND (lower(email_at_order) = v_email OR whatsapp_at_order = v_whatsapp)
    ) THEN
      RAISE EXCEPTION 'TRIAL_ALREADY_USED';
    END IF;
  ELSE
    v_effective_max_sites := p_max_sites;
    v_effective_lock_days := p_lock_days;

    -- Resolve & snap target point to 500m grid for standard plans
    IF p_lat IS NOT NULL AND p_lng IS NOT NULL
       AND ST_DWithin(
         v_pin.centre::geography,
         ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography,
         v_max_drag_m
       )
    THEN
      v_target_lat := p_lat;
      v_target_lng := p_lng;
    ELSE
      v_target_lat := ST_Y(v_pin.centre);
      v_target_lng := ST_X(v_pin.centre);
    END IF;

    v_snapped_pt := ST_SetSRID(
      ST_MakePoint(
        round((v_target_lng / 0.0045)::numeric) * 0.0045,
        round((v_target_lat / 0.0045)::numeric) * 0.0045
      ),
      4326
    );
  END IF;

  -- 3. Upsert customer by case-insensitive email
  SELECT user_id INTO v_user_id
    FROM sitefindr.users
   WHERE lower(email) = v_email;

  IF v_user_id IS NULL THEN
    INSERT INTO sitefindr.users (email, whatsapp, whatsapp_opt_in_at)
    VALUES (
      v_email,
      v_whatsapp,
      CASE WHEN p_whatsapp_opt_in THEN now() ELSE NULL END
    )
    RETURNING user_id INTO v_user_id;
  ELSE
    UPDATE sitefindr.users
       SET whatsapp = v_whatsapp,
           whatsapp_opt_in_at = COALESCE(
             whatsapp_opt_in_at,
             CASE WHEN p_whatsapp_opt_in THEN now() ELSE NULL END
           ),
           updated_at = now()
     WHERE user_id = v_user_id;
  END IF;

  -- 4. Create order in 'created' state (rolled back if NO_SITES_AVAILABLE is raised)
  INSERT INTO sitefindr.orders (
    order_ref, user_id, pincode, plan, site_count, lock_days,
    email_at_order, whatsapp_at_order, gstin, billing_state,
    base_amount_paise, gst_amount_paise, status, terms_accepted_at
  )
  VALUES (
    p_order_ref, v_user_id, p_pincode, v_plan, 0, v_effective_lock_days,
    v_email, v_whatsapp, NULLIF(trim(COALESCE(p_gstin, '')), ''),
    NULLIF(trim(COALESCE(p_billing_state, '')), ''),
    p_base_paise, p_gst_paise, 'created', now()
  )
  RETURNING order_id INTO v_order_id;

  -- 5. Atomically claim sites
  IF v_plan = 'trial' THEN
    -- Best sellable site in the chosen pin code:
    -- 1) field_checked = true, 2) green/yellow window (> 90 days),
    -- 3) freshest detection, 4) nearest to pin centre.
    FOR r IN
      SELECT s.site_id
        FROM sitefindr.site_data s
       WHERE s.pincode = p_pincode
         AND s.review = 'approved'
         AND s.availability NOT IN ('retired', 'not_a_site')
         AND (s.availability = 'available' OR s.reserved_until < now())
       ORDER BY
         s.field_checked DESC,
         CASE
           WHEN s.window_ends_at IS NOT NULL
                AND (EXTRACT(EPOCH FROM (s.window_ends_at - now())) / 86400.0) > 90
           THEN 0
           ELSE 1
         END ASC,
         s.detected_at DESC,
         s.location <-> v_pin.centre ASC
       LIMIT 10
    LOOP
      UPDATE sitefindr.site_data
         SET availability = 'held',
             reserved_until = now() + interval '15 minutes',
             reserved_order_id = v_order_id
       WHERE site_id = r.site_id
         AND review = 'approved'
         AND availability NOT IN ('retired', 'not_a_site')
         AND (availability = 'available' OR reserved_until < now());

      IF FOUND THEN
        v_claimed_count := 1;
        INSERT INTO sitefindr.order_sites (order_id, site_id, site_no, status)
        VALUES (v_order_id, r.site_id, 1, 'held');
        EXIT;
      END IF;
    END LOOP;
  ELSE
    FOR r IN
      SELECT s.site_id
        FROM sitefindr.site_data s
       WHERE s.review = 'approved'
         AND s.availability NOT IN ('retired', 'not_a_site')
         AND (s.availability = 'available' OR s.reserved_until < now())
         AND ST_DWithin(s.location::geography, v_snapped_pt::geography, p_radius_m)
       ORDER BY s.location <-> v_snapped_pt
       LIMIT v_effective_max_sites * 3
    LOOP
      UPDATE sitefindr.site_data
         SET availability = 'held',
             reserved_until = now() + interval '15 minutes',
             reserved_order_id = v_order_id
       WHERE site_id = r.site_id
         AND review = 'approved'
         AND availability NOT IN ('retired', 'not_a_site')
         AND (availability = 'available' OR reserved_until < now());

      IF FOUND THEN
        v_claimed_count := v_claimed_count + 1;
        INSERT INTO sitefindr.order_sites (order_id, site_id, site_no, status)
        VALUES (v_order_id, r.site_id, v_claimed_count, 'held');
        EXIT WHEN v_claimed_count >= v_effective_max_sites;
      END IF;
    END LOOP;
  END IF;

  IF v_claimed_count = 0 THEN
    RAISE EXCEPTION 'NO_SITES_AVAILABLE';
  END IF;

  UPDATE sitefindr.orders
     SET site_count = v_claimed_count
   WHERE order_id = v_order_id;

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'order_ref', p_order_ref,
    'site_count', v_claimed_count,
    'total_paise', p_base_paise + p_gst_paise
  );
END;
$function$
;

CREATE OR REPLACE FUNCTION sitefindr.fail_order_payment(p_razorpay_order_id text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'sitefindr', 'public'
AS $function$
DECLARE
  v_order record;
BEGIN
  SELECT * INTO v_order
    FROM sitefindr.orders
   WHERE razorpay_order_id = p_razorpay_order_id
   FOR UPDATE;

  IF NOT FOUND OR v_order.status <> 'created' THEN
    RETURN;
  END IF;

  UPDATE sitefindr.orders
     SET status = 'cancelled'
   WHERE order_id = v_order.order_id;

  UPDATE sitefindr.site_data s
     SET availability = 'available',
         reserved_until = NULL,
         reserved_order_id = NULL
    FROM sitefindr.order_sites os
   WHERE os.order_id = v_order.order_id
     AND s.site_id = os.site_id
     AND s.reserved_order_id = v_order.order_id
     AND s.availability = 'held';

  UPDATE sitefindr.order_sites
     SET status = 'released'
   WHERE order_id = v_order.order_id;
END;
$function$
;

CREATE OR REPLACE FUNCTION sitefindr.get_live_pincode_counts()
 RETURNS TABLE(pincode text, area_name text, sellable_count integer, last_updated_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'sitefindr', 'public'
AS $function$
  SELECT
    trim(p.pincode)::text AS pincode,
    p.area_name,
    COUNT(s.site_id) FILTER (
      WHERE s.review = 'approved'
        AND s.availability NOT IN ('retired', 'not_a_site')
        AND (s.availability = 'available' OR s.reserved_until < now())
    )::integer AS sellable_count,
    MAX(s.last_seen_at) FILTER (
      WHERE s.review = 'approved'
    ) AS last_updated_at
  FROM sitefindr.pincodes p
  LEFT JOIN sitefindr.site_data s
    ON s.pincode = p.pincode
  WHERE p.is_live = true
  GROUP BY p.pincode, p.area_name
  ORDER BY sellable_count DESC, p.pincode ASC;
$function$
;

CREATE OR REPLACE FUNCTION sitefindr.get_nearby_live_pincode(p_pin text)
 RETURNS TABLE(pincode text, area_name text, sellable_count integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'sitefindr', 'public', 'extensions'
AS $function$
  WITH target AS (
    SELECT centre
      FROM sitefindr.pincodes
     WHERE trim(pincode)::text = trim(p_pin)
  )
  SELECT
    trim(p.pincode)::text AS pincode,
    p.area_name,
    COUNT(s.site_id)::integer AS sellable_count
  FROM sitefindr.pincodes p
  JOIN sitefindr.site_data s
    ON s.pincode = p.pincode
   AND s.review = 'approved'
   AND s.availability NOT IN ('retired', 'not_a_site')
   AND (s.availability = 'available' OR s.reserved_until < now())
  LEFT JOIN target t ON true
  WHERE p.is_live = true
    AND trim(p.pincode)::text <> trim(p_pin)
  GROUP BY p.pincode, p.area_name, p.centre, t.centre
  HAVING COUNT(s.site_id) > 0
  ORDER BY
    CASE WHEN t.centre IS NOT NULL THEN p.centre <-> t.centre ELSE 0 END ASC,
    COUNT(s.site_id) DESC
  LIMIT 1;
$function$
;

CREATE OR REPLACE FUNCTION sitefindr.get_pin_sellable_count(p_pin text)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'sitefindr', 'public'
AS $function$
  SELECT CASE
    WHEN trim(p_pin) ~ '^[0-9]{6}$' THEN (
      SELECT COUNT(*)::integer
      FROM sitefindr.site_data s
      WHERE s.pincode = trim(p_pin)::char(6)
        AND s.review = 'approved'
        AND s.availability NOT IN ('retired', 'not_a_site')
        AND (s.availability = 'available' OR s.reserved_until < now())
    )
    ELSE 0
  END;
$function$
;

CREATE OR REPLACE FUNCTION sitefindr.get_preview_sites(p_pin text, p_lat double precision DEFAULT NULL::double precision, p_lng double precision DEFAULT NULL::double precision, p_radius_m integer DEFAULT 1000, p_limit integer DEFAULT 35)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'sitefindr', 'public', 'extensions'
AS $function$
DECLARE
  v_pin record;
  v_target_lat double precision;
  v_target_lng double precision;
  v_snapped_pt geometry(Point, 4326);
  v_max_drag_m constant double precision := 2500.0;
  v_total_count integer := 0;
  v_rounded text;
  v_sites jsonb := '[]'::jsonb;
BEGIN
  SELECT pincode, area_name, centre, is_live
    INTO v_pin
    FROM sitefindr.pincodes
   WHERE pincode = p_pin;

  IF NOT FOUND OR NOT v_pin.is_live THEN
    RETURN jsonb_build_object(
      'is_live', false,
      'area_name', COALESCE(v_pin.area_name, NULL),
      'centre_lat', CASE WHEN v_pin.centre IS NOT NULL THEN ST_Y(v_pin.centre) ELSE NULL END,
      'centre_lng', CASE WHEN v_pin.centre IS NOT NULL THEN ST_X(v_pin.centre) ELSE NULL END,
      'available_count', 0,
      'rounded_count', '0 sites',
      'sites', '[]'::jsonb
    );
  END IF;

  IF p_lat IS NOT NULL AND p_lng IS NOT NULL
     AND ST_DWithin(
       v_pin.centre::geography,
       ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography,
       v_max_drag_m
     )
  THEN
    v_target_lat := p_lat;
    v_target_lng := p_lng;
  ELSE
    v_target_lat := ST_Y(v_pin.centre);
    v_target_lng := ST_X(v_pin.centre);
  END IF;

  v_snapped_pt := ST_SetSRID(
    ST_MakePoint(
      round((v_target_lng / 0.0045)::numeric) * 0.0045,
      round((v_target_lat / 0.0045)::numeric) * 0.0045
    ),
    4326
  );

  SELECT count(*)::integer
    INTO v_total_count
    FROM sitefindr.site_data s
   WHERE s.review = 'approved'
     AND s.availability NOT IN ('retired', 'not_a_site')
     AND (s.availability = 'available' OR s.reserved_until < now())
     AND ST_DWithin(s.location::geography, v_snapped_pt::geography, p_radius_m);

  IF v_total_count = 0 THEN
    v_rounded := '0 sites';
  ELSIF v_total_count < 5 THEN
    v_rounded := '1–4 sites';
  ELSE
    v_rounded := ((v_total_count / 5) * 5)::text || '+ sites';
  END IF;

  WITH matched AS (
    SELECT
      row_number() OVER (ORDER BY s.location <-> v_snapped_pt)::integer AS site_no,
      s.stage::text AS raw_stage,
      s.field_checked,
      GREATEST(0, floor(EXTRACT(EPOCH FROM (now() - s.detected_at)) / 86400.0)::integer) AS detected_days_ago,
      (EXTRACT(EPOCH FROM (s.window_ends_at - now())) / 86400.0) AS days_left
    FROM sitefindr.site_data s
    WHERE s.review = 'approved'
      AND s.availability NOT IN ('retired', 'not_a_site')
      AND (s.availability = 'available' OR s.reserved_until < now())
      AND ST_DWithin(s.location::geography, v_snapped_pt::geography, p_radius_m)
    ORDER BY s.location <-> v_snapped_pt
    LIMIT p_limit
  )
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'siteNo', m.site_no,
        'stage', CASE m.raw_stage
          WHEN 'groundwork' THEN 'Groundwork'
          WHEN 'structure_rising' THEN 'Structure rising'
          ELSE 'Structure standing'
        END,
        'windowColor', CASE
          WHEN m.days_left > 180 THEN 'green'
          WHEN m.days_left > 90 THEN 'yellow'
          WHEN m.days_left > 30 THEN 'orange'
          ELSE 'red'
        END,
        'windowLabel', CASE
          WHEN m.days_left > 180 THEN '6+ months'
          WHEN m.days_left > 90 THEN '3–6 months'
          WHEN m.days_left > 30 THEN '1–3 months'
          ELSE '1 month or less'
        END,
        'fieldChecked', m.field_checked,
        'detectedDaysAgo', m.detected_days_ago
      )
      ORDER BY m.site_no
    ),
    '[]'::jsonb
  )
  INTO v_sites
  FROM matched m;

  RETURN jsonb_build_object(
    'is_live', true,
    'area_name', v_pin.area_name,
    'centre_lat', ST_Y(v_pin.centre),
    'centre_lng', ST_X(v_pin.centre),
    'available_count', v_total_count,
    'rounded_count', v_rounded,
    'sites', v_sites
  );
END;
$function$
;

CREATE OR REPLACE FUNCTION sitefindr.get_recent_lock_count(p_pin text)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'sitefindr', 'public'
AS $function$
  SELECT CASE
    WHEN trim(p_pin) ~ '^[0-9]{6}$' THEN (
      SELECT COUNT(DISTINCT os.site_id)::integer
      FROM sitefindr.order_sites os
      JOIN sitefindr.orders o
        ON o.order_id = os.order_id
      JOIN sitefindr.site_data s
        ON s.site_id = os.site_id
      WHERE s.pincode = trim(p_pin)::char(6)
        AND o.status IN ('paid', 'delivered')
        AND o.paid_at >= now() - interval '7 days'
        AND os.status <> 'released'
    )
    ELSE 0
  END;
$function$
;

CREATE OR REPLACE FUNCTION sitefindr.report_campaigns(p_days integer DEFAULT 30)
 RETURNS TABLE(utm_source text, utm_medium text, utm_campaign text, checkouts bigint, paid bigint, paid_pct numeric, revenue_paise bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'sitefindr', 'public'
AS $function$
  SELECT coalesce(utm_source, referrer_host, '(direct)'),
         coalesce(utm_medium, CASE WHEN referrer_host IS NOT NULL THEN '(referral)' ELSE '(none)' END),
         coalesce(utm_campaign, '(none)'),
         count(*),
         count(*) FILTER (WHERE status IN ('paid', 'delivered')),
         round(100.0 * count(*) FILTER (WHERE status IN ('paid', 'delivered')) / nullif(count(*), 0), 1),
         coalesce(sum(base_amount_paise + gst_amount_paise) FILTER (WHERE status IN ('paid', 'delivered')), 0)
    FROM sitefindr.orders
   WHERE created_at > now() - make_interval(days => p_days)
   GROUP BY 1, 2, 3
   ORDER BY 5 DESC, 4 DESC;
$function$
;

CREATE OR REPLACE FUNCTION sitefindr.report_orders_by_hour()
 RETURNS TABLE(dow integer, hour integer, checkouts bigint, paid bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'sitefindr', 'public'
AS $function$
  SELECT extract(dow  FROM created_at AT TIME ZONE 'Asia/Kolkata')::int,
         extract(hour FROM created_at AT TIME ZONE 'Asia/Kolkata')::int,
         count(*),
         count(*) FILTER (WHERE status IN ('paid', 'delivered'))
    FROM sitefindr.orders
   GROUP BY 1, 2
   ORDER BY 1, 2;
$function$
;

CREATE OR REPLACE FUNCTION sitefindr.report_plan_pin(p_days integer DEFAULT 30)
 RETURNS TABLE(plan text, pincode text, checkouts bigint, paid bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'sitefindr', 'public'
AS $function$
  SELECT plan,
         pincode::text,
         count(*),
         count(*) FILTER (WHERE status IN ('paid', 'delivered'))
    FROM sitefindr.orders
   WHERE created_at > now() - make_interval(days => p_days)
   GROUP BY 1, 2
   ORDER BY 4 DESC, 3 DESC;
$function$
;