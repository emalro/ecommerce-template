import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261229172633 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "store_campaign" add column if not exists "placement" text not null default 'carousel', add column if not exists "product_id" text null, add column if not exists "image_only" boolean not null default false;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "store_campaign" drop column if exists "placement", drop column if exists "product_id", drop column if exists "image_only";`);
  }

}
