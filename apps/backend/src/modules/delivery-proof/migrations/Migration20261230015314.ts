import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261230015314 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "delivery_proof" ("id" text not null, "order_id" text not null, "kind" text check ("kind" in ('receipt', 'slip', 'screenshot')) not null, "filename" text not null, "mime_type" text not null, "content" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "delivery_proof_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_delivery_proof_order_id" ON "delivery_proof" ("order_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_delivery_proof_deleted_at" ON "delivery_proof" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "delivery_proof" cascade;`);
  }

}
