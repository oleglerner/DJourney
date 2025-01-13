/*
  # Add unique constraint for dating app credentials

  1. Changes
    - Add unique constraint on id and platform columns
    - This allows upsert operations to work correctly with these columns
*/

-- Add unique constraint for id and platform combination
ALTER TABLE dating_app_credentials
ADD CONSTRAINT dating_app_credentials_id_platform_key UNIQUE (id, platform);