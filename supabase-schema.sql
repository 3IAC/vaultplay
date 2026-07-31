-- ============================================================
-- VaultPlay Supabase Schema
-- Run this in your Supabase SQL Editor
-- ============================================================

-- Profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  username text UNIQUE,
  avatar_url text,
  balance bigint DEFAULT 10000,
  total_wins int DEFAULT 0,
  total_losses int DEFAULT 0,
  biggest_win bigint DEFAULT 0,
  games_played int DEFAULT 0,
  last_login timestamp with time zone,
  runner_high_score int DEFAULT 0,
  hop_high_score int DEFAULT 0,
  created_at timestamp with time zone DEFAULT now()
);

-- Transactions table
CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  game text NOT NULL,
  amount bigint NOT NULL,
  result text NOT NULL CHECK (result IN ('win', 'loss', 'push')),
  created_at timestamp with time zone DEFAULT now()
);

-- Pokemon collection
CREATE TABLE IF NOT EXISTS pokemon_collection (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  card_name text NOT NULL,
  card_rarity text NOT NULL,
  card_type text NOT NULL,
  card_number int NOT NULL,
  card_image_url text,
  obtained_at timestamp with time zone DEFAULT now()
);

-- Active game states (for Mines and Hi-Lo persistence)
CREATE TABLE IF NOT EXISTS active_mines_game (
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE PRIMARY KEY,
  mine_positions int[] NOT NULL,
  mine_count int NOT NULL,
  bet bigint NOT NULL,
  revealed int[] NOT NULL DEFAULT '{}',
  created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE IF NOT EXISTS active_crash_game (
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE PRIMARY KEY,
  bet bigint NOT NULL,
  crash_point float NOT NULL,
  auto_cashout float,
  created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE IF NOT EXISTS active_hilo_game (
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE PRIMARY KEY,
  shoe jsonb NOT NULL,
  current_card jsonb NOT NULL,
  bet bigint NOT NULL,
  multiplier float DEFAULT 1.0,
  chain int DEFAULT 0,
  created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE IF NOT EXISTS active_videopoker_game (
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE PRIMARY KEY,
  cards jsonb NOT NULL,
  remaining_shoe jsonb NOT NULL,
  bet bigint NOT NULL,
  created_at timestamp with time zone DEFAULT now()
);

-- ============================================================
-- Row Level Security
-- ============================================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE pokemon_collection ENABLE ROW LEVEL SECURITY;
ALTER TABLE active_mines_game ENABLE ROW LEVEL SECURITY;
ALTER TABLE active_crash_game ENABLE ROW LEVEL SECURITY;
ALTER TABLE active_hilo_game ENABLE ROW LEVEL SECURITY;
ALTER TABLE active_videopoker_game ENABLE ROW LEVEL SECURITY;

-- Profiles: users can read all (for leaderboard), write own
CREATE POLICY "Public read profiles" ON profiles FOR SELECT USING (true);
CREATE POLICY "Users update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users insert own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- Transactions: users can read/insert own
CREATE POLICY "Users read own transactions" ON transactions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Service role insert transactions" ON transactions FOR INSERT WITH CHECK (true);

-- Pokemon collection: users can read own
CREATE POLICY "Users read own collection" ON pokemon_collection FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Service role insert collection" ON pokemon_collection FOR INSERT WITH CHECK (true);

-- Active game states
CREATE POLICY "Service role access mines" ON active_mines_game USING (true) WITH CHECK (true);
CREATE POLICY "Service role access crash" ON active_crash_game USING (true) WITH CHECK (true);
CREATE POLICY "Service role access hilo" ON active_hilo_game USING (true) WITH CHECK (true);
CREATE POLICY "Service role access videopoker" ON active_videopoker_game USING (true) WITH CHECK (true);

-- ============================================================
-- Atomic balance update function (prevents race conditions)
-- ============================================================

CREATE OR REPLACE FUNCTION update_balance(p_user_id uuid, p_delta bigint)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
AS $$
  UPDATE profiles
  SET balance = GREATEST(0, balance + p_delta)
  WHERE id = p_user_id;
$$;

-- Grant execute to authenticated and service role
GRANT EXECUTE ON FUNCTION update_balance TO authenticated;
GRANT EXECUTE ON FUNCTION update_balance TO service_role;

-- ============================================================
-- Auto-create profile on signup trigger
-- ============================================================

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO profiles (id, username, avatar_url, balance)
  VALUES (
    NEW.id,
    COALESCE(
      NEW.raw_user_meta_data->>'username',
      LOWER(REPLACE(COALESCE(NEW.raw_user_meta_data->>'full_name', ''), ' ', '_')) || '_' || SUBSTRING(NEW.id::text, 1, 4)
    ),
    NEW.raw_user_meta_data->>'avatar_url',
    10000
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ============================================================
-- Indexes for performance
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_created_at ON transactions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_pokemon_user_id ON pokemon_collection(user_id);
CREATE INDEX IF NOT EXISTS idx_profiles_balance ON profiles(balance DESC);
CREATE INDEX IF NOT EXISTS idx_profiles_biggest_win ON profiles(biggest_win DESC);
