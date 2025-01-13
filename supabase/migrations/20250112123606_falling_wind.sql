/*
  # Create dating app credentials table

  1. New Tables
    - `dating_app_credentials`
      - `id` (uuid, primary key)
      - `platform` (text) - The dating app platform (e.g., 'bumble', 'tinder')
      - `email` (text) - User's email for the platform
      - `credentials` (jsonb) - Encrypted credentials for the platform
      - `last_updated` (timestamptz) - Last update timestamp
      - `created_at` (timestamptz) - Creation timestamp

  2. Security
    - Enable RLS on `dating_app_credentials` table
    - Add policy for authenticated users to manage their own credentials
*/

CREATE TABLE IF NOT EXISTS dating_app_credentials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  platform text NOT NULL,
  email text NOT NULL,
  credentials jsonb NOT NULL,
  last_updated timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE dating_app_credentials ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own credentials"
  ON dating_app_credentials
  FOR ALL
  TO authenticated
  USING (auth.uid() = id);

-- Create unique constraint for platform + email combination
CREATE UNIQUE INDEX dating_app_credentials_platform_email_idx ON dating_app_credentials (platform, email);