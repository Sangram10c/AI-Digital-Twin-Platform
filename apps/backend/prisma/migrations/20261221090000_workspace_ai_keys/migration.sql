ALTER TABLE workspace_gemini_credentials RENAME TO workspace_ai_credentials;
ALTER TABLE workspace_ai_credentials RENAME CONSTRAINT workspace_gemini_credentials_workspace_id_fkey TO workspace_ai_credentials_workspace_id_fkey;
ALTER TABLE workspace_ai_credentials
 DROP CONSTRAINT workspace_gemini_credentials_pkey,
 ADD COLUMN provider TEXT NOT NULL DEFAULT 'gemini',
 ADD COLUMN model TEXT NOT NULL DEFAULT 'gemini-3.1-flash-lite',
 ADD COLUMN suffix TEXT,
 ADD COLUMN tokens BIGINT NOT NULL DEFAULT 0,
 ADD COLUMN unmetered INTEGER NOT NULL DEFAULT 0,
 ADD PRIMARY KEY (workspace_id, provider);
