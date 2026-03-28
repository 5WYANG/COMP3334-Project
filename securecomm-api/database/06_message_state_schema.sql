USE securecomm;

SET @db_name = DATABASE();

SET @has_read_at = (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = @db_name
    AND TABLE_NAME = 'messages'
    AND COLUMN_NAME = 'read_at'
);

SET @add_read_at_sql = IF(
  @has_read_at = 0,
  'ALTER TABLE messages ADD COLUMN read_at DATETIME NULL AFTER delivered_at',
  'SELECT 1'
);

PREPARE add_read_at_stmt FROM @add_read_at_sql;
EXECUTE add_read_at_stmt;
DEALLOCATE PREPARE add_read_at_stmt;

SET @has_read_index = (
  SELECT COUNT(*)
  FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = @db_name
    AND TABLE_NAME = 'messages'
    AND INDEX_NAME = 'idx_messages_conversation_receiver_read'
);

SET @add_read_index_sql = IF(
  @has_read_index = 0,
  'CREATE INDEX idx_messages_conversation_receiver_read ON messages (conversation_id, receiver_id, read_at, created_at)',
  'SELECT 1'
);

PREPARE add_read_index_stmt FROM @add_read_index_sql;
EXECUTE add_read_index_stmt;
DEALLOCATE PREPARE add_read_index_stmt;
