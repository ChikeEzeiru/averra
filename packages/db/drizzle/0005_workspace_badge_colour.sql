ALTER TABLE "workspaces" ADD COLUMN "badge_colour" text DEFAULT (ARRAY['#a7c9ff', '#b8e3c6', '#ffd3a8', '#f5c2d4', '#d4c8f5', '#a8e0e6', '#f2e29b', '#c9d6cf', '#cde8a1', '#ffbfae', '#ead9b8', '#ecc0ec', '#9fd8c8', '#b8c2f2', '#cfdbe6', '#d6c6b4']::text[])[floor(random() * 16)::int + 1] NOT NULL;--> statement-breakpoint
-- Keep the colour existing workspaces already show. Until now the app picked it from the workspace id
-- (h = h * 31 + char code, kept to 32 bits, then h mod 8 into the original 8 colours); store that result.
CREATE FUNCTION "averra_badge_hash"(t text) RETURNS bigint LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE h bigint := 0;
BEGIN
    FOR i IN 1..length(t) LOOP
        h := (h * 31 + ascii(substr(t, i, 1))) % 4294967296;
    END LOOP;
    RETURN h;
END $$;--> statement-breakpoint
UPDATE "workspaces" SET "badge_colour" = (ARRAY['#a7c9ff', '#b8e3c6', '#ffd3a8', '#f5c2d4', '#d4c8f5', '#a8e0e6', '#f2e29b', '#c9d6cf']::text[])[("averra_badge_hash"("id"::text) % 8)::int + 1];--> statement-breakpoint
DROP FUNCTION "averra_badge_hash"(text);
