import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261229230703 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "price_change" ("id" text not null, "percent" real not null, "category_name" text null, "brand_name" text null, "user_email" text not null, "items" jsonb not null, "undone_at" timestamptz null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "price_change_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_price_change_deleted_at" ON "price_change" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "price_change" cascade;`);
  }

}
