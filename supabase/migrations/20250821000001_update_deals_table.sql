-- Update deals table structure
-- Add professional relationship and datetime fields
-- Remove pipeline_column_id and currency columns

-- Add new columns
ALTER TABLE deals 
  ADD COLUMN professional_id UUID REFERENCES professionals(id) ON DELETE SET NULL,
  ADD COLUMN appointment_datetime TIMESTAMP WITH TIME ZONE;

-- Remove old columns (if they exist)
ALTER TABLE deals DROP COLUMN IF EXISTS pipeline_column_id;
ALTER TABLE deals DROP COLUMN IF EXISTS currency;
ALTER TABLE deals DROP COLUMN IF EXISTS expected_close_date;

-- Create index for performance
CREATE INDEX idx_deals_professional_id ON deals(professional_id);
CREATE INDEX idx_deals_appointment_datetime ON deals(appointment_datetime);

-- Update RLS policies (no changes needed as they reference user_id which remains unchanged)
