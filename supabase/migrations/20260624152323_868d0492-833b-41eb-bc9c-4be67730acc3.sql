
-- Roles enum + table
CREATE TYPE public.app_role AS ENUM ('customer', 'consultant', 'admin');
CREATE TYPE public.project_status AS ENUM ('draft', 'monitoring', 'verified', 'paused', 'rejected');
CREATE TYPE public.disaster_status AS ENUM ('secure', 'anomaly');
CREATE TYPE public.ecosystem_type AS ENUM ('mangrove', 'seaweed', 'forest', 'peatland');
CREATE TYPE public.credit_status AS ENUM ('available', 'sold', 'locked');

-- profiles
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  full_name TEXT,
  org TEXT,
  wallet_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Profiles viewable by everyone authenticated" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

-- user_roles
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

-- Auto-create profile + customer role on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email,'@',1)))
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'customer') ON CONFLICT DO NOTHING;
  RETURN NEW;
END; $$;

CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Projects (public read for marketplace)
CREATE TABLE public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  description TEXT,
  ecosystem public.ecosystem_type NOT NULL,
  area_ha NUMERIC NOT NULL,
  region TEXT,
  country TEXT,
  lat NUMERIC,
  lng NUMERIC,
  geojson JSONB,
  carbon_ton NUMERIC NOT NULL DEFAULT 0,
  co2e_ton NUMERIC NOT NULL DEFAULT 0,
  status public.project_status NOT NULL DEFAULT 'draft',
  disaster_status public.disaster_status NOT NULL DEFAULT 'secure',
  cover_emoji TEXT DEFAULT '🌲',
  banner_color TEXT DEFAULT 'bg-emerald-800',
  last_scan_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.projects TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.projects TO authenticated;
GRANT ALL ON public.projects TO service_role;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Projects are publicly viewable" ON public.projects FOR SELECT USING (true);
CREATE POLICY "Owners can insert" ON public.projects FOR INSERT TO authenticated WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "Owners can update own projects" ON public.projects FOR UPDATE TO authenticated
  USING (auth.uid() = owner_id OR public.has_role(auth.uid(),'consultant') OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins can delete" ON public.projects FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'admin'));

-- Carbon credits listings
CREATE TABLE public.carbon_credits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  volume_cct NUMERIC NOT NULL,
  remaining_cct NUMERIC NOT NULL,
  price_matic NUMERIC NOT NULL,
  status public.credit_status NOT NULL DEFAULT 'available',
  certificate_no TEXT,
  standard TEXT,
  nft_token_id TEXT,
  listed BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.carbon_credits TO anon;
GRANT SELECT, INSERT, UPDATE ON public.carbon_credits TO authenticated;
GRANT ALL ON public.carbon_credits TO service_role;
ALTER TABLE public.carbon_credits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Listings publicly viewable" ON public.carbon_credits FOR SELECT USING (true);
CREATE POLICY "Project owners and consultants can manage credits" ON public.carbon_credits FOR ALL TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.owner_id = auth.uid())
    OR public.has_role(auth.uid(),'consultant') OR public.has_role(auth.uid(),'admin')
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.owner_id = auth.uid())
    OR public.has_role(auth.uid(),'consultant') OR public.has_role(auth.uid(),'admin')
  );

-- Transactions (purchase history)
CREATE TABLE public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  credit_id UUID NOT NULL REFERENCES public.carbon_credits(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  buyer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  seller_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  volume_cct NUMERIC NOT NULL,
  unit_price_matic NUMERIC NOT NULL,
  total_matic NUMERIC NOT NULL,
  tx_hash TEXT NOT NULL,
  buyer_wallet TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.transactions TO authenticated;
GRANT ALL ON public.transactions TO service_role;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users see own purchases" ON public.transactions FOR SELECT TO authenticated
  USING (auth.uid() = buyer_id OR auth.uid() = seller_id OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "Users insert own purchases" ON public.transactions FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = buyer_id);

-- Disaster alerts (NASA FIRMS cache)
CREATE TABLE public.disaster_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  alert_type TEXT NOT NULL,
  severity TEXT,
  lat NUMERIC,
  lng NUMERIC,
  source TEXT,
  detected_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved BOOLEAN NOT NULL DEFAULT false
);
GRANT SELECT ON public.disaster_alerts TO anon;
GRANT SELECT, INSERT, UPDATE ON public.disaster_alerts TO authenticated;
GRANT ALL ON public.disaster_alerts TO service_role;
ALTER TABLE public.disaster_alerts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Alerts publicly viewable" ON public.disaster_alerts FOR SELECT USING (true);
CREATE POLICY "Consultants/admins manage alerts" ON public.disaster_alerts FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'consultant') OR public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'consultant') OR public.has_role(auth.uid(),'admin'));
