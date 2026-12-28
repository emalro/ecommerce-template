import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261228182042 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "store_campaign" add column if not exists "image_mobile" text null, add column if not exists "category_id" text null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "store_campaign" drop column if exists "image_mobile", drop column if exists "category_id";`);
  }

}
