USE securecomm;

CREATE TABLE IF NOT EXISTS identity_keys (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  public_key TEXT NOT NULL,
  fingerprint VARCHAR(255) NOT NULL,
  is_current BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_identity_keys_user_id (user_id),
  CONSTRAINT fk_identity_keys_user_id
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS conversations (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_a_id BIGINT UNSIGNED NOT NULL,
  user_b_id BIGINT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_conversations_pair (user_a_id, user_b_id),
  KEY idx_conversations_user_a_id (user_a_id),
  KEY idx_conversations_user_b_id (user_b_id),
  CONSTRAINT fk_conversations_user_a_id
    FOREIGN KEY (user_a_id) REFERENCES users(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_conversations_user_b_id
    FOREIGN KEY (user_b_id) REFERENCES users(id)
    ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS messages (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  conversation_id BIGINT UNSIGNED NOT NULL,
  sender_id BIGINT UNSIGNED NOT NULL,
  receiver_id BIGINT UNSIGNED NOT NULL,
  ciphertext TEXT NOT NULL,
  nonce VARCHAR(255) NOT NULL,
  aad_metadata JSON NULL,
  message_counter BIGINT UNSIGNED NOT NULL,
  delivery_status ENUM('queued', 'sent', 'delivered') NOT NULL DEFAULT 'sent',
  ttl_seconds INT UNSIGNED NULL,
  expires_at DATETIME NULL,
  sent_at DATETIME NULL,
  delivered_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_messages_conversation_id (conversation_id),
  KEY idx_messages_sender_id (sender_id),
  KEY idx_messages_receiver_id (receiver_id),
  CONSTRAINT fk_messages_conversation_id
    FOREIGN KEY (conversation_id) REFERENCES conversations(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_messages_sender_id
    FOREIGN KEY (sender_id) REFERENCES users(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_messages_receiver_id
    FOREIGN KEY (receiver_id) REFERENCES users(id)
    ON DELETE CASCADE
);
