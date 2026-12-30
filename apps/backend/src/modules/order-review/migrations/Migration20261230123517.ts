import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261230123517 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "order_review" add column if not exists "card_holder" text null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "order_review" drop column if exists "card_holder";`);
  }

}
