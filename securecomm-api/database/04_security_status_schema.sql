USE securecomm;

SET @column_exists := (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'securecomm'
    AND TABLE_NAME = 'contacts'
    AND COLUMN_NAME = 'key_changed'
);

SET @alter_sql := IF(
  @column_exists = 0,
  'ALTER TABLE contacts ADD COLUMN key_changed BOOLEAN NOT NULL DEFAULT FALSE AFTER verified',
  'SELECT 1'
);

PREPARE stmt FROM @alter_sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
