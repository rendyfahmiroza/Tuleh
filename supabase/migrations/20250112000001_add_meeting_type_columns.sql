-- Add meeting_type and zoom columns to not_meetings table
ALTER TABLE not_meetings
ADD COLUMN IF NOT EXISTS meeting_type text DEFAULT 'offline',
ADD COLUMN IF NOT EXISTS zoom_id text,
ADD COLUMN IF NOT EXISTS zoom_passcode text,
ADD COLUMN IF NOT EXISTS zoom_link text;

-- Add notes and conclusion columns if they don't exist
ALTER TABLE not_meetings
ADD COLUMN IF NOT EXISTS notes text,
ADD COLUMN IF NOT EXISTS conclusion text;
