# Auth Schema

Run [01_auth_schema.sql](C:\Users\patri\Desktop\COMP3334\COMP3334_Group\securecomm-api\database\01_auth_schema.sql) first to create the `securecomm` database plus the two tables needed for the auth module:

- `users`
- `user_sessions`

Then run [02_contacts_schema.sql](C:\Users\patri\Desktop\COMP3334\COMP3334_Group\securecomm-api\database\02_contacts_schema.sql) to add:

- `friend_requests`
- `contacts`

Then run [03_messaging_schema.sql](C:\Users\patri\Desktop\COMP3334\COMP3334_Group\securecomm-api\database\03_messaging_schema.sql) to add:

- `identity_keys`
- `conversations`
- `messages`

Then run [04_security_status_schema.sql](C:\Users\patri\Desktop\COMP3334\COMP3334_Group\securecomm-api\database\04_security_status_schema.sql) to add:

- `contacts.key_changed`

Then run [05_message_replay_schema.sql](C:\Users\patri\Desktop\COMP3334\COMP3334_Group\securecomm-api\database\05_message_replay_schema.sql) to add:

- `messages.client_message_id`
- a unique replay/duplicate protection key on client message ids

Then run [06_message_state_schema.sql](C:\Users\patri\Desktop\COMP3334\COMP3334_Group\securecomm-api\database\06_message_state_schema.sql) to add:

- `messages.read_at`
- an index used for unread counting and pagination

## Why these two tables come first

This is the smallest schema that lets the current backend auth flow work:

- `register` inserts into `users`
- `login` reads from `users`
- `verify-otp` reads from `users` and inserts into `user_sessions`
- `logout` updates `user_sessions`

## Suggested local setup

1. Start MySQL on `127.0.0.1:3306`
2. Copy [.env.example](C:\Users\patri\Desktop\COMP3334\COMP3334_Group\securecomm-api\.env.example) to `.env`
3. Fill in your local MySQL username and password
4. Run the SQL file in MySQL Workbench or the MySQL CLI
5. Start the backend with:

```bash
pnpm start
```
