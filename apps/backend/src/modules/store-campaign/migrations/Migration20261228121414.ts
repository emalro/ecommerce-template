import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261228121414 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "store_campaign" ("id" text not null, "title" text not null, "text" text null, "image" text null, "link" text null, "starts_at" timestamptz null, "ends_at" timestamptz null, "paused" boolean not null default false, "show_countdown" boolean not null default true, "price_list_id" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "store_campaign_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_store_campaign_deleted_at" ON "store_campaign" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "store_campaign" cascade;`);
  }

}
