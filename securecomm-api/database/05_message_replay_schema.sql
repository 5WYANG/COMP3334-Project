USE securecomm;

SET @client_message_id_exists := (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'securecomm'
    AND TABLE_NAME = 'messages'
    AND COLUMN_NAME = 'client_message_id'
);

SET @alter_column_sql := IF(
  @client_message_id_exists = 0,
  'ALTER TABLE messages ADD COLUMN client_message_id VARCHAR(255) NULL AFTER nonce',
  'SELECT 1'
);

PREPARE stmt_add_column FROM @alter_column_sql;
EXECUTE stmt_add_column;
DEALLOCATE PREPARE stmt_add_column;

SET @client_message_index_exists := (
  SELECT COUNT(*)
  FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = 'securecomm'
    AND TABLE_NAME = 'messages'
    AND INDEX_NAME = 'uq_messages_client_message'
);

SET @alter_index_sql := IF(
  @client_message_index_exists = 0,
  'ALTER TABLE messages ADD UNIQUE KEY uq_messages_client_message (conversation_id, sender_id, client_message_id)',
  'SELECT 1'
);

PREPARE stmt_add_index FROM @alter_index_sql;
EXECUTE stmt_add_index;
DEALLOCATE PREPARE stmt_add_index;
