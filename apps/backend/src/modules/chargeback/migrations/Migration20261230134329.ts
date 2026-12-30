import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261230134329 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "chargeback" drop constraint if exists "chargeback_case_number_unique";`);
    this.addSql(`create table if not exists "chargeback" ("id" text not null, "order_id" text not null, "case_number" text not null, "reason" text check ("reason" in ('not_received', 'unrecognized', 'not_as_described', 'other')) not null, "amount" real not null, "due_at" timestamptz not null, "result" text check ("result" in ('open', 'submitted', 'won', 'lost', 'discarded')) not null default 'open', "created_by" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "chargeback_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_chargeback_order_id" ON "chargeback" ("order_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_chargeback_case_number_unique" ON "chargeback" ("case_number") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_chargeback_deleted_at" ON "chargeback" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "chargeback" cascade;`);
  }

}
