import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261226041033 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "withdrawal_request" drop constraint if exists "withdrawal_request_code_unique";`);
    this.addSql(`create table if not exists "withdrawal_request" ("id" text not null, "code" text not null, "name" text not null, "email" text not null, "order_number" text not null, "message" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "withdrawal_request_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_withdrawal_request_code_unique" ON "withdrawal_request" ("code") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_withdrawal_request_deleted_at" ON "withdrawal_request" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "withdrawal_request" cascade;`);
  }

}
