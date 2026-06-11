CREATE TABLE "eliminations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"game_id" uuid NOT NULL,
	"killer_id" uuid NOT NULL,
	"victim_id" uuid NOT NULL,
	"object" text,
	"location" text,
	"order_index" integer NOT NULL,
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "games" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"status" text DEFAULT 'lobby' NOT NULL,
	"mode" text DEFAULT 'standard' NOT NULL,
	"default_objects" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"default_locations" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"winner_player_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"started_at" timestamp with time zone,
	"finished_at" timestamp with time zone,
	CONSTRAINT "games_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "pending_kills" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"game_id" uuid NOT NULL,
	"killer_id" uuid NOT NULL,
	"victim_id" uuid NOT NULL,
	"killer_confirmed" boolean DEFAULT false NOT NULL,
	"victim_confirmed" boolean DEFAULT false NOT NULL,
	"resolved" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"resolved_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "players" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"game_id" uuid NOT NULL,
	"name" text NOT NULL,
	"is_host" boolean DEFAULT false NOT NULL,
	"is_alive" boolean DEFAULT true NOT NULL,
	"elimination_count" integer DEFAULT 0 NOT NULL,
	"current_target_id" uuid,
	"current_object" text,
	"current_location" text,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "eliminations" ADD CONSTRAINT "eliminations_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "eliminations" ADD CONSTRAINT "eliminations_killer_id_players_id_fk" FOREIGN KEY ("killer_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "eliminations" ADD CONSTRAINT "eliminations_victim_id_players_id_fk" FOREIGN KEY ("victim_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pending_kills" ADD CONSTRAINT "pending_kills_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pending_kills" ADD CONSTRAINT "pending_kills_killer_id_players_id_fk" FOREIGN KEY ("killer_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pending_kills" ADD CONSTRAINT "pending_kills_victim_id_players_id_fk" FOREIGN KEY ("victim_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "players" ADD CONSTRAINT "players_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "players" ADD CONSTRAINT "players_current_target_id_players_id_fk" FOREIGN KEY ("current_target_id") REFERENCES "public"."players"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "eliminations_game_idx" ON "eliminations" USING btree ("game_id","order_index");--> statement-breakpoint
CREATE INDEX "pending_kills_game_idx" ON "pending_kills" USING btree ("game_id");--> statement-breakpoint
CREATE UNIQUE INDEX "pending_kills_active_pair" ON "pending_kills" USING btree ("game_id","killer_id","victim_id") WHERE resolved = false;--> statement-breakpoint
CREATE INDEX "players_game_id_idx" ON "players" USING btree ("game_id");