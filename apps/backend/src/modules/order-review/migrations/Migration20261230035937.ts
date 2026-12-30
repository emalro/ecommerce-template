import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261230035937 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "order_review" drop constraint if exists "order_review_order_id_unique";`);
    this.addSql(`create table if not exists "order_review" ("id" text not null, "order_id" text not null, "approved_at" timestamptz null, "approved_by" text null, "disputed_at" timestamptz null, "disputed_by" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "order_review_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_order_review_order_id_unique" ON "order_review" ("order_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_order_review_deleted_at" ON "order_review" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "order_review" cascade;`);
  }

}
