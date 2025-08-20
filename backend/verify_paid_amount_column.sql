-- Verify and add paid_amount column if it doesn't exist

-- 1. Check if paid_amount column exists
SELECT 
    COLUMN_NAME,
    DATA_TYPE,
    IS_NULLABLE,
    COLUMN_DEFAULT,
    COLUMN_COMMENT
FROM information_schema.columns 
WHERE table_schema = 'chantierpro_db' 
AND table_name = 'tasks' 
AND column_name = 'paid_amount';

-- 2. If the above query returns no results, run this to add the column:
-- ALTER TABLE tasks 
-- ADD COLUMN paid_amount DECIMAL(10,2) DEFAULT 0.00 NOT NULL 
-- COMMENT 'Amount actually paid for this task (supports partial payments)';

-- 3. Update existing records where is_paid = true but paid_amount = 0
-- UPDATE tasks 
-- SET paid_amount = COALESCE(amount, 0.00) 
-- WHERE is_paid = true AND paid_amount = 0.00;

-- 4. Verify the column was added and data updated
SELECT 
    id,
    name,
    amount,
    paid_amount,
    is_paid,
    is_received
FROM tasks 
WHERE amount > 0
ORDER BY id;
