/*
  # Update dating_app_credentials table structure

  1. Changes
    - Drop email column
    - Set NOT NULL constraints with defaults
    - Add column comments
*/

-- Drop the email column and its unique constraint
ALTER TABLE dating_app_credentials DROP COLUMN IF EXISTS email;

-- Update column constraints one at a time
ALTER TABLE dating_app_credentials ALTER COLUMN credentials SET NOT NULL;
ALTER TABLE dating_app_credentials ALTER COLUMN platform SET NOT NULL;
ALTER TABLE dating_app_credentials ALTER COLUMN last_updated SET NOT NULL;
ALTER TABLE dating_app_credentials ALTER COLUMN created_at SET NOT NULL;

-- Set default values
ALTER TABLE dating_app_credentials ALTER COLUMN last_updated SET DEFAULT now();
ALTER TABLE dating_app_credentials ALTER COLUMN created_at SET DEFAULT now();

-- Add column comments
COMMENT ON COLUMN dating_app_credentials.id IS 'References auth.users.id';
COMMENT ON COLUMN dating_app_credentials.platform IS 'Dating platform identifier (e.g., bumble, tinder)';
COMMENT ON COLUMN dating_app_credentials.credentials IS 'Encrypted credentials for the platform';
COMMENT ON COLUMN dating_app_credentials.custom_headers IS 'Custom headers for API requests';
COMMENT ON COLUMN dating_app_credentials.is_custom_auth IS 'Whether using custom authentication';