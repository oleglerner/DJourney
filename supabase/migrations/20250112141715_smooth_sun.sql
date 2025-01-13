/*
  # Update dating app credentials schema

  1. New Tables
    - `dating_app_credentials`
      - `id` (uuid, primary key)
      - `platform` (text)
      - `credentials` (jsonb)
      - `custom_headers` (jsonb)
      - `is_custom_auth` (boolean)
      - `last_updated` (timestamptz)
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on `dating_app_credentials` table
    - Add policy for authenticated users to manage their own credentials

  3. Indexes
    - Create index for faster queries on custom auth
*/

-- Create the table if it doesn't exist
CREATE TABLE IF NOT EXISTS dating_app_credentials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  platform text NOT NULL,
  credentials jsonb NOT NULL,
  custom_headers jsonb,
  is_custom_auth boolean DEFAULT false,
  last_updated timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE dating_app_credentials ENABLE ROW LEVEL SECURITY;

-- Create policy if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'dating_app_credentials' 
    AND policyname = 'Users can manage their own credentials'
  ) THEN
    CREATE POLICY "Users can manage their own credentials"
      ON dating_app_credentials
      FOR ALL
      TO authenticated
      USING (auth.uid() = id);
  END IF;
END $$;

-- Create index for faster queries on custom auth if it doesn't exist
CREATE INDEX IF NOT EXISTS dating_app_credentials_is_custom_auth_idx 
ON dating_app_credentials (is_custom_auth)
WHERE is_custom_auth = true;