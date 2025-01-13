/*
  # Update RLS policies for dating_app_credentials

  1. Changes
    - Drop existing RLS policy
    - Create new RLS policy using composite key
    - Add policy documentation
*/

-- Drop existing RLS policy
DROP POLICY IF EXISTS "Users can manage their own credentials" ON dating_app_credentials;

-- Create new RLS policy using composite key
CREATE POLICY "Users can manage their own credentials"
  ON dating_app_credentials
  FOR ALL
  TO authenticated
  USING (auth.uid() = id);

-- Add comment explaining the policy
COMMENT ON POLICY "Users can manage their own credentials" ON dating_app_credentials 
IS 'Allow users to manage their own credentials across multiple platforms';