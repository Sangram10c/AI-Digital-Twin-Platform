CREATE TABLE "workspace_gemini_credentials" (
    "workspace_id" UUID PRIMARY KEY REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "owner_id" UUID NOT NULL,
    "encrypted_key" TEXT NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL
);
