CREATE TABLE "account_groups" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"parent_id" text,
	"nature" text NOT NULL,
	"is_system" integer NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app_settings" (
	"id" text PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"value" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "backup_history" (
	"id" text PRIMARY KEY NOT NULL,
	"file_path" text NOT NULL,
	"file_size" integer,
	"status" text NOT NULL,
	"error_msg" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "categories" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"metal_type_id" text,
	"description" text,
	"is_active" integer NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "customers" (
	"id" text PRIMARY KEY NOT NULL,
	"ledger_id" text NOT NULL,
	"name" text NOT NULL,
	"phone" text,
	"email" text,
	"gst_number" text,
	"pan_number" text,
	"address" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	"deleted_at" text
);
--> statement-breakpoint
CREATE TABLE "item_groups" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"parent_id" text,
	"description" text,
	"is_active" integer NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	"is_system_default" integer NOT NULL,
	"fine_calc_type" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "item_masters" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"group_id" text,
	"metal_type_id" text NOT NULL,
	"used_in_studing" integer NOT NULL,
	"al_percent" real NOT NULL,
	"maintain_pc_stock" integer NOT NULL,
	"less_details" integer NOT NULL,
	"stock_method" text NOT NULL,
	"add_gwt" text NOT NULL,
	"restrict_beeds_less" integer NOT NULL,
	"restrict_gross_wt" integer NOT NULL,
	"restrict_tunch" integer NOT NULL,
	"restrict_tag_stock_less" integer NOT NULL,
	"restrict_batch" integer NOT NULL,
	"restrict_others_in_sale" integer NOT NULL,
	"restrict_wstg" integer NOT NULL,
	"restrict_wstg_lbr" integer NOT NULL,
	"restrict_pc" integer NOT NULL,
	"restrict_rate_tunch" integer NOT NULL,
	"restrict_fine_amt" integer NOT NULL,
	"restrict_sale_costrate" integer NOT NULL,
	"restrict_hm_no" integer NOT NULL,
	"restrict_pkt_wt" integer NOT NULL,
	"restrict_stamp" integer NOT NULL,
	"use_stamp" integer NOT NULL,
	"dia_stones_studded" integer NOT NULL,
	"display_in_sale" integer NOT NULL,
	"display_in_purchase" integer NOT NULL,
	"display_in_karigar" integer NOT NULL,
	"display_in_stock_reports" integer NOT NULL,
	"party_diamond_stone" integer NOT NULL,
	"dont_print_in_studed" integer NOT NULL,
	"dont_less_in_studed" integer NOT NULL,
	"is_active" integer NOT NULL,
	"deleted_at" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "journal_lines" (
	"id" text PRIMARY KEY NOT NULL,
	"voucher_id" text NOT NULL,
	"ledger_id" text NOT NULL,
	"debit_amount" real NOT NULL,
	"credit_amount" real NOT NULL,
	"narration" text,
	"dr_gold_fine" real NOT NULL,
	"cr_gold_fine" real NOT NULL,
	"dr_silver_fine" real NOT NULL,
	"cr_silver_fine" real NOT NULL
);
--> statement-breakpoint
CREATE TABLE "journal_vouchers" (
	"id" text PRIMARY KEY NOT NULL,
	"voucher_type_id" text NOT NULL,
	"voucher_number" text NOT NULL,
	"date" text NOT NULL,
	"narration" text,
	"reference_id" text,
	"reference_type" text,
	"is_cancelled" integer NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	"gold_weight" real,
	"gold_tunch" real,
	"gold_wastage" real,
	"gold_fine" real,
	"silver_weight" real,
	"silver_tunch" real,
	"silver_wastage" real,
	"silver_fine" real,
	"bill_id" text,
	"bill_type" text
);
--> statement-breakpoint
CREATE TABLE "ledgers" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"group_id" text NOT NULL,
	"opening_balance" real NOT NULL,
	"balance_type" text NOT NULL,
	"phone" text,
	"email" text,
	"gst_number" text,
	"pan_number" text,
	"address" text,
	"is_system" integer NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	"deleted_at" text
);
--> statement-breakpoint
CREATE TABLE "lots" (
	"id" text PRIMARY KEY NOT NULL,
	"lot_number" text NOT NULL,
	"metal_type_id" text NOT NULL,
	"purity_id" text NOT NULL,
	"date" text NOT NULL,
	"gross_weight" real NOT NULL,
	"stone_weight" real NOT NULL,
	"net_weight" real NOT NULL,
	"wastage_weight" real NOT NULL,
	"pure_weight" real NOT NULL,
	"notes" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "metal_types" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"symbol" text NOT NULL,
	"is_active" integer NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "old_gold_exchanges" (
	"id" text PRIMARY KEY NOT NULL,
	"sales_invoice_id" text NOT NULL,
	"metal_type_id" text NOT NULL,
	"purity_id" text NOT NULL,
	"gross_weight" real NOT NULL,
	"net_weight" real NOT NULL,
	"rate_per_gram" real NOT NULL,
	"exchange_value" real NOT NULL,
	"notes" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "opening_stock_rows" (
	"id" text PRIMARY KEY NOT NULL,
	"voucher_id" text NOT NULL,
	"sort_order" integer NOT NULL,
	"item_name" text NOT NULL,
	"remarks" text,
	"image_path" text,
	"stamp_name" text,
	"unit" text,
	"pieces" integer NOT NULL,
	"gross_weight" real NOT NULL,
	"less_weight" real NOT NULL,
	"net_weight" real NOT NULL,
	"tunch" real NOT NULL,
	"wastage" real NOT NULL,
	"rate" real NOT NULL,
	"labour" real NOT NULL,
	"labour_on" text NOT NULL,
	"other_amount" real NOT NULL,
	"gold_fine" real NOT NULL,
	"sil_fine" real NOT NULL,
	"total" real NOT NULL,
	"created_at" text NOT NULL,
	"is_sold" integer NOT NULL,
	"item_master_id" text
);
--> statement-breakpoint
CREATE TABLE "opening_stock_vouchers" (
	"id" text PRIMARY KEY NOT NULL,
	"date" text NOT NULL,
	"bill_no" text NOT NULL,
	"narration" text,
	"entry_type" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "opening_stocks" (
	"id" text PRIMARY KEY NOT NULL,
	"stock_item_id" text NOT NULL,
	"quantity" integer NOT NULL,
	"rate" real NOT NULL,
	"date" text NOT NULL,
	"financial_year" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "party_details" (
	"id" text PRIMARY KEY NOT NULL,
	"ledger_id" text NOT NULL,
	"mobile" text,
	"city" text,
	"state" text,
	"state_code" text,
	"pin" text,
	"country" text NOT NULL,
	"location" text,
	"website" text,
	"occupation" text,
	"dob" text,
	"anniversary_date" text,
	"ref_remark" text,
	"type_code" text NOT NULL,
	"is_e_commerce" integer NOT NULL,
	"tds_type" text,
	"tds_rate" real NOT NULL,
	"tcs_rate" real NOT NULL,
	"hm_no" text,
	"uid_number" text,
	"tan_number" text,
	"cst_number" text,
	"msme" integer NOT NULL,
	"msme_category" text,
	"bank_name" text,
	"bank_branch" text,
	"bank_account_number" text,
	"bank_ifsc" text,
	"bank_account_type" text,
	"opening_gold_fine" real NOT NULL,
	"opening_gold_type" text NOT NULL,
	"opening_silver_fine" real NOT NULL,
	"opening_silver_type" text NOT NULL,
	"opening_balance_date" text,
	"discount_percent" real NOT NULL,
	"com_path" text,
	"file_path" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payments" (
	"id" text PRIMARY KEY NOT NULL,
	"sales_invoice_id" text NOT NULL,
	"mode" text NOT NULL,
	"amount" real NOT NULL,
	"reference_number" text,
	"date" text NOT NULL,
	"notes" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "purchase_returns" (
	"id" text PRIMARY KEY NOT NULL,
	"purchase_voucher_id" text NOT NULL,
	"voucher_number" text NOT NULL,
	"date" text NOT NULL,
	"reason" text,
	"total_amount" real NOT NULL,
	"journal_voucher_id" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "purchase_voucher_items" (
	"id" text PRIMARY KEY NOT NULL,
	"purchase_voucher_id" text NOT NULL,
	"stock_item_id" text,
	"item_master_id" text,
	"gross_weight" real NOT NULL,
	"stone_weight" real NOT NULL,
	"net_weight" real NOT NULL,
	"pure_weight" real NOT NULL,
	"purity_id" text,
	"making_charges" real NOT NULL,
	"stone_charges" real NOT NULL,
	"amount" real NOT NULL,
	"sort_order" integer NOT NULL,
	"item_name" text NOT NULL,
	"item_type" text NOT NULL,
	"pieces" integer NOT NULL,
	"unit" text,
	"less_weight" real NOT NULL,
	"tunch" real NOT NULL,
	"wastage" real NOT NULL,
	"rate_per_gram" real NOT NULL,
	"labour_on" text NOT NULL,
	"item_total" real NOT NULL,
	"stamp_id" text,
	"remarks" text,
	"image_path" text,
	"is_sold" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "purchase_vouchers" (
	"id" text PRIMARY KEY NOT NULL,
	"supplier_id" text NOT NULL,
	"voucher_number" text NOT NULL,
	"date" text NOT NULL,
	"purchase_type" text NOT NULL,
	"metal_type_id" text NOT NULL,
	"purity_id" text NOT NULL,
	"metal_rate" real NOT NULL,
	"gross_weight" real NOT NULL,
	"stone_weight" real NOT NULL,
	"net_weight" real NOT NULL,
	"making_charges" real NOT NULL,
	"stone_charges" real NOT NULL,
	"other_charges" real NOT NULL,
	"discount_amount" real NOT NULL,
	"taxable_amount" real NOT NULL,
	"gst_rate" real NOT NULL,
	"gst_amount" real NOT NULL,
	"total_amount" real NOT NULL,
	"notes" text,
	"status" text NOT NULL,
	"journal_voucher_id" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	"series" text NOT NULL,
	"party_ledger_id" text,
	"bill_narration" text,
	"cash_account_id" text,
	"goods_delivered" integer NOT NULL,
	"is_final_voucher" integer NOT NULL,
	"discount_percent" real NOT NULL,
	"round_off" real NOT NULL,
	"form_state_json" text
);
--> statement-breakpoint
CREATE TABLE "purity_options" (
	"id" text PRIMARY KEY NOT NULL,
	"metal_type_id" text NOT NULL,
	"label" text NOT NULL,
	"purity_percent" real NOT NULL,
	"is_active" integer NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sales_invoice_items" (
	"id" text PRIMARY KEY NOT NULL,
	"sales_invoice_id" text NOT NULL,
	"stock_item_id" text,
	"item_master_id" text,
	"item_name" text NOT NULL,
	"item_type" text NOT NULL,
	"pieces" integer NOT NULL,
	"unit" text,
	"gross_weight" real NOT NULL,
	"less_weight" real NOT NULL,
	"stone_weight" real NOT NULL,
	"net_weight" real NOT NULL,
	"tunch" real NOT NULL,
	"wastage" real NOT NULL,
	"pure_weight" real NOT NULL,
	"rate_per_gram" real NOT NULL,
	"making_charges" real NOT NULL,
	"labour_on" text NOT NULL,
	"stone_charges" real NOT NULL,
	"discount_amount" real NOT NULL,
	"gst_rate" real NOT NULL,
	"gst_amount" real NOT NULL,
	"item_total" real NOT NULL,
	"stamp_id" text,
	"remarks" text,
	"image_path" text,
	"sort_order" integer NOT NULL,
	"tag_id" text,
	"tag_source" text
);
--> statement-breakpoint
CREATE TABLE "sales_invoices" (
	"id" text PRIMARY KEY NOT NULL,
	"customer_id" text NOT NULL,
	"voucher_number" text NOT NULL,
	"date" text NOT NULL,
	"subtotal" real NOT NULL,
	"discount_amount" real NOT NULL,
	"taxable_amount" real NOT NULL,
	"gst_amount" real NOT NULL,
	"total_amount" real NOT NULL,
	"old_gold_value" real NOT NULL,
	"net_payable" real NOT NULL,
	"amount_received" real NOT NULL,
	"balance_due" real NOT NULL,
	"notes" text,
	"status" text NOT NULL,
	"journal_voucher_id" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	"series" text NOT NULL,
	"voucher_type" text NOT NULL,
	"party_ledger_id" text,
	"narration" text,
	"cash_account_id" text,
	"goods_delivered" integer NOT NULL,
	"is_final_voucher" integer NOT NULL,
	"discount_percent" real NOT NULL,
	"round_off" real NOT NULL,
	"form_state_json" text
);
--> statement-breakpoint
CREATE TABLE "sales_returns" (
	"id" text PRIMARY KEY NOT NULL,
	"sales_invoice_id" text NOT NULL,
	"voucher_number" text NOT NULL,
	"date" text NOT NULL,
	"reason" text,
	"return_amount" real NOT NULL,
	"journal_voucher_id" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "stamps" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"link_to" text NOT NULL,
	"link_to_item" text,
	"is_active" integer NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "stock_items" (
	"id" text PRIMARY KEY NOT NULL,
	"tag_number" text NOT NULL,
	"barcode" text,
	"name" text NOT NULL,
	"description" text,
	"category_id" text,
	"metal_type_id" text NOT NULL,
	"purity_id" text NOT NULL,
	"lot_id" text,
	"gross_weight" real NOT NULL,
	"stone_weight" real NOT NULL,
	"net_weight" real NOT NULL,
	"pure_weight" real NOT NULL,
	"making_charges" real NOT NULL,
	"making_charges_type" text NOT NULL,
	"stone_charges" real NOT NULL,
	"purchase_rate" real NOT NULL,
	"mrp" real NOT NULL,
	"status" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	"deleted_at" text
);
--> statement-breakpoint
CREATE TABLE "suppliers" (
	"id" text PRIMARY KEY NOT NULL,
	"ledger_id" text NOT NULL,
	"name" text NOT NULL,
	"phone" text,
	"email" text,
	"gst_number" text,
	"pan_number" text,
	"address" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	"deleted_at" text
);
--> statement-breakpoint
CREATE TABLE "sync_log" (
	"id" text PRIMARY KEY NOT NULL,
	"table_name" text NOT NULL,
	"record_id" text NOT NULL,
	"operation" text NOT NULL,
	"payload_json" text NOT NULL,
	"created_at" text NOT NULL,
	"synced_at" text,
	"sync_status" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"pin_hash" text NOT NULL,
	"role" text NOT NULL,
	"is_active" integer NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	"deleted_at" text
);
--> statement-breakpoint
CREATE TABLE "voucher_types" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"code" text NOT NULL,
	"prefix" text NOT NULL,
	"next_number" integer NOT NULL,
	"affects_stock" integer NOT NULL,
	"is_system" integer NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wastage_records" (
	"id" text PRIMARY KEY NOT NULL,
	"lot_id" text,
	"stock_item_id" text,
	"wastage_weight" real NOT NULL,
	"date" text NOT NULL,
	"notes" text,
	"created_at" text NOT NULL
);
