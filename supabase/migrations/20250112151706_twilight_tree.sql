/*
  # Add connection status tracking

  1. New Columns
    - `is_connected` (boolean) - Tracks if the credentials are valid and connected
    - `last_connection_check` (timestamptz) - When the connection was last verified

  2. Changes
    - Add new columns to track connection status
    - Add index for faster queries on connection status
*/

-- Add new columns for connection tracking
ALTER TABLE dating_app_credentials 
ADD COLUMN IF NOT EXISTS is_connected boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS last_connection_check timestamptz DEFAULT now();

-- Add index for connection status queries
CREATE INDEX IF NOT EXISTS idx_dating_app_credentials_connection 
ON dating_app_credentials(is_connected) 
WHERE is_connected = true;