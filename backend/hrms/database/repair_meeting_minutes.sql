-- Run against the existing HRMS database with the backend stopped, after backup.
-- Only the minutes columns are added or widened; no rows/tables are deleted.
-- Repeatable: already-correct columns are left untouched.
USE hrms_db;

SET @repair_sql = CASE
  WHEN NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='hrms_meetings' AND column_name='minutes_draft')
    THEN 'ALTER TABLE hrms_meetings ADD COLUMN minutes_draft LONGTEXT NULL'
  WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='hrms_meetings' AND column_name='minutes_draft' AND data_type <> 'longtext')
    THEN 'ALTER TABLE hrms_meetings MODIFY COLUMN minutes_draft LONGTEXT NULL'
  ELSE 'SELECT ''minutes_draft already correct'' AS result' END;
PREPARE repair_stmt FROM @repair_sql;
EXECUTE repair_stmt;
DEALLOCATE PREPARE repair_stmt;

SET @repair_sql = CASE
  WHEN NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='hrms_meetings' AND column_name='minutes_published')
    THEN 'ALTER TABLE hrms_meetings ADD COLUMN minutes_published LONGTEXT NULL'
  WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='hrms_meetings' AND column_name='minutes_published' AND data_type <> 'longtext')
    THEN 'ALTER TABLE hrms_meetings MODIFY COLUMN minutes_published LONGTEXT NULL'
  ELSE 'SELECT ''minutes_published already correct'' AS result' END;
PREPARE repair_stmt FROM @repair_sql;
EXECUTE repair_stmt;
DEALLOCATE PREPARE repair_stmt;

-- Verify the columns required by the minutes workflow.
SHOW COLUMNS FROM hrms_meetings LIKE 'minutes%';
