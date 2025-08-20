-- Manual database fix script
-- This script will clean up the failed Flyway migration and add the paid_amount column

-- 1. Remove the failed migration entry from flyway_schema_history
DELETE FROM flyway_schema_history WHERE version = '4';

-- 2. Check if paid_amount column already exists
SELECT COUNT(*) as column_exists 
FROM information_schema.columns 
WHERE table_schema = 'chantierpro_db' 
AND table_name = 'tasks' 
AND column_name = 'paid_amount';

-- 3. Add paid_amount column if it doesn't exist
-- (Run this only if the above query returns 0)
ALTER TABLE tasks 
ADD COLUMN paid_amount DECIMAL(10,2) DEFAULT 0.00 NOT NULL 
COMMENT 'Amount actually paid for this task (supports partial payments)';

-- 4. Update existing records: if task is marked as paid, set paid_amount = amount
UPDATE tasks 
SET paid_amount = COALESCE(amount, 0.00) 
WHERE is_paid = true AND paid_amount = 0.00;

-- 5. Insert the successful migration record into flyway_schema_history
INSERT INTO flyway_schema_history (
    installed_rank, 
    version, 
    description, 
    type, 
    script, 
    checksum, 
    installed_by, 
    installed_on, 
    execution_time, 
    success
) VALUES (
    (SELECT COALESCE(MAX(installed_rank), 0) + 1 FROM flyway_schema_history f), 
    '5', 
    'add paid amount column safe', 
    'SQL', 
    'V5__add_paid_amount_column_safe.sql', 
    -1234567890, 
    'manual_fix', 
    NOW(), 
    1, 
    1
);
