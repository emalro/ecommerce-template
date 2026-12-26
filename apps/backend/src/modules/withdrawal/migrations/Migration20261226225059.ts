import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261226225059 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "withdrawal_request" add column if not exists "resolved_at" timestamptz null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "withdrawal_request" drop column if exists "resolved_at";`);
  }

}
