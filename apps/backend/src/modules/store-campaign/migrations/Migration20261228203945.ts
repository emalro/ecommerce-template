import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261228203945 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "store_campaign" add column if not exists "button_text" text null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "store_campaign" drop column if exists "button_text";`);
  }

}
