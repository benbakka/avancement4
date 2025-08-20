-- Add paid_amount column to tasks table for partial payment support (safe version)
-- This migration uses conditional logic to avoid conflicts

-- Check if column exists and add it only if it doesn't exist
SET @sql = (
    SELECT IF(
        COUNT(*) = 0,
        'ALTER TABLE tasks ADD COLUMN paid_amount DECIMAL(10,2) DEFAULT 0.00 NOT NULL COMMENT ''Amount actually paid for this task (supports partial payments)''',
        'SELECT ''Column paid_amount already exists'' as message'
    )
    FROM information_schema.columns 
    WHERE table_schema = DATABASE() 
    AND table_name = 'tasks' 
    AND column_name = 'paid_amount'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Update existing records: if task is marked as paid, set paid_amount = amount
-- Only update if paid_amount is 0 (to avoid overwriting existing data)
UPDATE tasks 
SET paid_amount = COALESCE(amount, 0.00) 
WHERE is_paid = true AND paid_amount = 0.00;
