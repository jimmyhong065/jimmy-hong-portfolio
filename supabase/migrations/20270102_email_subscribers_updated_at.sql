-- email-subscribe uses updated_at for the 10-minute confirmation-mail cooldown.
-- Production table was created without it (schema.sql had drifted ahead).
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

ALTER TABLE email_subscribers ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

DROP TRIGGER IF EXISTS email_subscribers_set_updated_at ON email_subscribers;
CREATE TRIGGER email_subscribers_set_updated_at
  BEFORE UPDATE ON email_subscribers
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
