/*
  # Fix credentials save

  1. Changes
    - Drop existing unique constraint
    - Add composite primary key for id and platform
    - Add index for faster lookups

  2. Security
    - Maintains existing RLS policies
*/

-- Drop the existing unique constraint if it exists
ALTER TABLE dating_app_credentials 
DROP CONSTRAINT IF EXISTS dating_app_credentials_id_platform_key;

-- Drop the existing primary key
ALTER TABLE dating_app_credentials 
DROP CONSTRAINT IF EXISTS dating_app_credentials_pkey;

-- Add composite primary key
ALTER TABLE dating_app_credentials
ADD PRIMARY KEY (id, platform);

-- Add index for platform lookups
CREATE INDEX IF NOT EXISTS idx_dating_app_credentials_platform 
ON dating_app_credentials(platform);