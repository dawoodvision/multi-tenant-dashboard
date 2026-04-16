-- ============================================
-- MULTI-TENANT DASHBOARD - COMPLETE SETUP
-- Run this in Supabase SQL Editor
-- ============================================

-- 1. Create tables
CREATE TABLE IF NOT EXISTS organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('admin', 'user')),
  full_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  amount DECIMAL(10,2) NOT NULL,
  date DATE NOT NULL,
  category TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Insert organizations
INSERT INTO organizations (name) VALUES ('Tech Solutions'), ('Sparking Asia')
ON CONFLICT (id) DO NOTHING;

-- 3. Enable RLS
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE activities ENABLE ROW LEVEL SECURITY;

-- 4. Helper function
CREATE OR REPLACE FUNCTION get_user_org_id()
RETURNS UUID AS $$
  SELECT organization_id FROM profiles WHERE id = auth.uid();
$$ LANGUAGE SQL STABLE;

-- 5. RLS Policies
DROP POLICY IF EXISTS "Users can view their own organization" ON organizations;
CREATE POLICY "Users can view their own organization"
  ON organizations FOR SELECT
  USING (id = (SELECT organization_id FROM profiles WHERE id = auth.uid()));

DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "role_based_access" ON activities;
CREATE POLICY "role_based_access"
  ON activities
  USING (
    organization_id = get_user_org_id()
    AND (
      (SELECT role FROM profiles WHERE id = auth.uid()) = 'admin'
      OR user_id = auth.uid()
    )
  );

-- 6. Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, organization_id, role, full_name)
  VALUES (
    NEW.id,
    (SELECT id FROM organizations LIMIT 1),
    'user',
    NEW.email
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 7. Insert sample data (profiles + activities)
-- Note: First create users in Auth (emails below) then run this part.
-- For evaluator convenience, we provide a block that safely inserts if profiles exist.

DO $$
BEGIN
  -- Insert profiles (only if corresponding auth users exist)
  -- Dawood
  IF EXISTS (SELECT 1 FROM auth.users WHERE email = 'dawood@techsolutions.com') THEN
    INSERT INTO profiles (id, organization_id, role, full_name)
    VALUES ((SELECT id FROM auth.users WHERE email = 'dawood@techsolutions.com'), (SELECT id FROM organizations WHERE name = 'Tech Solutions'), 'admin', 'Dawood')
    ON CONFLICT (id) DO NOTHING;
  END IF;
  -- Haris
  IF EXISTS (SELECT 1 FROM auth.users WHERE email = 'haris@techsolutions.com') THEN
    INSERT INTO profiles (id, organization_id, role, full_name)
    VALUES ((SELECT id FROM auth.users WHERE email = 'haris@techsolutions.com'), (SELECT id FROM organizations WHERE name = 'Tech Solutions'), 'user', 'Haris')
    ON CONFLICT (id) DO NOTHING;
  END IF;
  -- Bilal
  IF EXISTS (SELECT 1 FROM auth.users WHERE email = 'bilal@sparkingasia.com') THEN
    INSERT INTO profiles (id, organization_id, role, full_name)
    VALUES ((SELECT id FROM auth.users WHERE email = 'bilal@sparkingasia.com'), (SELECT id FROM organizations WHERE name = 'Sparking Asia'), 'admin', 'Bilal')
    ON CONFLICT (id) DO NOTHING;
  END IF;
  -- Zara
  IF EXISTS (SELECT 1 FROM auth.users WHERE email = 'zara@sparkingasia.com') THEN
    INSERT INTO profiles (id, organization_id, role, full_name)
    VALUES ((SELECT id FROM auth.users WHERE email = 'zara@sparkingasia.com'), (SELECT id FROM organizations WHERE name = 'Sparking Asia'), 'user', 'Zara')
    ON CONFLICT (id) DO NOTHING;
  END IF;

  -- Insert activities for each profile that exists
  -- Dawood
  IF EXISTS (SELECT 1 FROM profiles WHERE full_name = 'Dawood') THEN
    INSERT INTO activities (organization_id, user_id, amount, date, category) VALUES
      ((SELECT id FROM organizations WHERE name = 'Tech Solutions'), (SELECT id FROM profiles WHERE full_name = 'Dawood'), 100.00, '2025-03-01', 'Sales'),
      ((SELECT id FROM organizations WHERE name = 'Tech Solutions'), (SELECT id FROM profiles WHERE full_name = 'Dawood'), 150.00, '2025-03-02', 'Sales'),
      ((SELECT id FROM organizations WHERE name = 'Tech Solutions'), (SELECT id FROM profiles WHERE full_name = 'Dawood'), 120.00, '2025-03-03', 'Sales'),
      ((SELECT id FROM organizations WHERE name = 'Tech Solutions'), (SELECT id FROM profiles WHERE full_name = 'Dawood'), 80.00,  '2025-03-04', 'Service'),
      ((SELECT id FROM organizations WHERE name = 'Tech Solutions'), (SELECT id FROM profiles WHERE full_name = 'Dawood'), 90.00,  '2025-03-05', 'Service')
    ON CONFLICT DO NOTHING;
  END IF;

  -- Haris
  IF EXISTS (SELECT 1 FROM profiles WHERE full_name = 'Haris') THEN
    INSERT INTO activities (organization_id, user_id, amount, date, category) VALUES
      ((SELECT id FROM organizations WHERE name = 'Tech Solutions'), (SELECT id FROM profiles WHERE full_name = 'Haris'), 50.00, '2025-03-01', 'Sales'),
      ((SELECT id FROM organizations WHERE name = 'Tech Solutions'), (SELECT id FROM profiles WHERE full_name = 'Haris'), 60.00, '2025-03-03', 'Service'),
      ((SELECT id FROM organizations WHERE name = 'Tech Solutions'), (SELECT id FROM profiles WHERE full_name = 'Haris'), 45.00, '2025-03-04', 'Service')
    ON CONFLICT DO NOTHING;
  END IF;

  -- Bilal
  IF EXISTS (SELECT 1 FROM profiles WHERE full_name = 'Bilal') THEN
    INSERT INTO activities (organization_id, user_id, amount, date, category) VALUES
      ((SELECT id FROM organizations WHERE name = 'Sparking Asia'), (SELECT id FROM profiles WHERE full_name = 'Bilal'), 200.00, '2025-03-02', 'Sales'),
      ((SELECT id FROM organizations WHERE name = 'Sparking Asia'), (SELECT id FROM profiles WHERE full_name = 'Bilal'), 250.00, '2025-03-04', 'Sales'),
      ((SELECT id FROM organizations WHERE name = 'Sparking Asia'), (SELECT id FROM profiles WHERE full_name = 'Bilal'), 180.00, '2025-03-05', 'Service')
    ON CONFLICT DO NOTHING;
  END IF;

  -- Zara
  IF EXISTS (SELECT 1 FROM profiles WHERE full_name = 'Zara') THEN
    INSERT INTO activities (organization_id, user_id, amount, date, category) VALUES
      ((SELECT id FROM organizations WHERE name = 'Sparking Asia'), (SELECT id FROM profiles WHERE full_name = 'Zara'), 120.00, '2025-03-06', 'Sales'),
      ((SELECT id FROM organizations WHERE name = 'Sparking Asia'), (SELECT id FROM profiles WHERE full_name = 'Zara'), 90.00,  '2025-03-07', 'Service'),
      ((SELECT id FROM organizations WHERE name = 'Sparking Asia'), (SELECT id FROM profiles WHERE full_name = 'Zara'), 60.00,  '2025-03-08', 'Sales')
    ON CONFLICT DO NOTHING;
  END IF;
END $$;