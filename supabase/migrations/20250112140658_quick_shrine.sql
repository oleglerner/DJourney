/*
  # Add custom headers storage for dating app credentials

  1. Changes
    - Add `custom_headers` column to store headers and cookies
    - Add `is_custom_auth` flag to identify custom authentication
    - Add index on `is_custom_auth` for faster queries

  2. Security
    - Maintain existing RLS policies
*/

-- Add new columns for custom headers
ALTER TABLE dating_app_credentials 
ADD COLUMN IF NOT EXISTS custom_headers jsonb,
ADD COLUMN IF NOT EXISTS is_custom_auth boolean DEFAULT false;

-- Add index for faster queries on custom auth
CREATE INDEX IF NOT EXISTS dating_app_credentials_is_custom_auth_idx 
ON dating_app_credentials (is_custom_auth)
WHERE is_custom_auth = true;