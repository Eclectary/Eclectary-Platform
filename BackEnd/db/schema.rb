# This file is auto-generated from the current state of the database. Instead
# of editing this file, please use the migrations feature of Active Record to
# incrementally modify your database, and then regenerate this schema definition.
#
# This file is the source Rails uses to define your schema when running `bin/rails
# db:schema:load`. When creating a new database, `bin/rails db:schema:load` tends to
# be faster and is potentially less error prone than running all of your
# migrations from scratch. Old migrations may fail to apply correctly if those
# migrations use external dependencies or application code.
#
# It's strongly recommended that you check this file into your version control system.

ActiveRecord::Schema[8.1].define(version: 2026_12_03_210000) do
  create_schema "extensions"

  # These are extensions that must be enabled in order to support this database
  enable_extension "extensions.pg_stat_statements"
  enable_extension "extensions.pgcrypto"
  enable_extension "extensions.uuid-ossp"
  enable_extension "pg_catalog.plpgsql"
  enable_extension "vault.supabase_vault"

  create_table "public.active_storage_attachments", force: :cascade do |t|
    t.bigint "blob_id", null: false
    t.datetime "created_at", null: false
    t.string "name", null: false
    t.bigint "record_id", null: false
    t.string "record_type", null: false
    t.index ["blob_id"], name: "index_active_storage_attachments_on_blob_id"
    t.index ["record_type", "record_id", "name", "blob_id"], name: "index_active_storage_attachments_uniqueness", unique: true
  end

  create_table "public.active_storage_blobs", force: :cascade do |t|
    t.bigint "byte_size", null: false
    t.string "checksum"
    t.string "content_type"
    t.datetime "created_at", null: false
    t.string "filename", null: false
    t.string "key", null: false
    t.text "metadata"
    t.string "service_name", null: false
    t.index ["key"], name: "index_active_storage_blobs_on_key", unique: true
  end

  create_table "public.active_storage_variant_records", force: :cascade do |t|
    t.bigint "blob_id", null: false
    t.string "variation_digest", null: false
    t.index ["blob_id", "variation_digest"], name: "index_active_storage_variant_records_uniqueness", unique: true
  end

  create_table "public.cart_items", force: :cascade do |t|
    t.bigint "cart_id", null: false
    t.datetime "created_at", null: false
    t.bigint "product_id", null: false
    t.integer "quantity", default: 1, null: false
    t.datetime "updated_at", null: false
    t.index ["cart_id", "product_id"], name: "index_cart_items_on_cart_id_and_product_id", unique: true
    t.index ["cart_id"], name: "index_cart_items_on_cart_id"
    t.index ["product_id"], name: "index_cart_items_on_product_id"
    t.check_constraint "quantity >= 1 AND quantity <= 99", name: "cart_items_quantity_between_1_and_99"
  end

  create_table "public.cart_merges", force: :cascade do |t|
    t.bigint "cart_id", null: false
    t.datetime "created_at", null: false
    t.string "merge_identifier", limit: 128, null: false
    t.jsonb "result", null: false
    t.datetime "updated_at", null: false
    t.index ["cart_id", "merge_identifier"], name: "index_cart_merges_on_cart_id_and_merge_identifier", unique: true
    t.index ["cart_id"], name: "index_cart_merges_on_cart_id"
  end

  create_table "public.carts", force: :cascade do |t|
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.bigint "user_id", null: false
    t.index ["user_id"], name: "index_carts_on_user_id", unique: true
  end

  create_table "public.categories", force: :cascade do |t|
    t.datetime "created_at", null: false
    t.string "name", null: false
    t.string "slug", null: false
    t.datetime "updated_at", null: false
    t.index ["slug"], name: "index_categories_on_slug", unique: true
  end

  create_table "public.order_items", force: :cascade do |t|
    t.datetime "created_at", null: false
    t.string "fulfillment_status", default: "unfulfilled", null: false
    t.bigint "order_id", null: false
    t.decimal "price", null: false
    t.bigint "product_id", null: false
    t.integer "quantity", default: 1, null: false
    t.bigint "seller_id", null: false
    t.datetime "updated_at", null: false
    t.index ["order_id"], name: "index_order_items_on_order_id"
    t.index ["product_id"], name: "index_order_items_on_product_id"
    t.index ["seller_id", "order_id"], name: "index_order_items_on_seller_id_and_order_id"
  end

  create_table "public.orders", force: :cascade do |t|
    t.datetime "created_at", null: false
    t.string "customer_email"
    t.string "customer_name"
    t.string "customer_phone"
    t.string "idempotency_fingerprint"
    t.string "idempotency_key"
    t.string "shipping_address"
    t.decimal "shipping_amount", precision: 10, scale: 2, default: "0.0", null: false
    t.string "shipping_city"
    t.string "shipping_postal_code"
    t.string "shipping_state"
    t.string "status", default: "pending", null: false
    t.datetime "updated_at", null: false
    t.bigint "user_id", null: false
    t.index ["user_id", "idempotency_key"], name: "index_orders_on_user_and_idempotency_key_unique", unique: true, where: "(idempotency_key IS NOT NULL)"
    t.index ["user_id"], name: "index_orders_on_user_id"
  end

  create_table "public.products", force: :cascade do |t|
    t.boolean "active", default: true, null: false
    t.string "approval_status", default: "pending", null: false
    t.bigint "category_id", null: false
    t.text "colors", default: [], null: false, array: true
    t.datetime "created_at", null: false
    t.text "description"
    t.text "intentions", default: [], null: false, array: true
    t.boolean "made_to_order", default: false, null: false
    t.text "materials", default: [], null: false, array: true
    t.boolean "personalizable", default: false, null: false
    t.decimal "price"
    t.bigint "seller_id", null: false
    t.string "subcategory"
    t.string "title"
    t.datetime "updated_at", null: false
    t.index ["active", "approval_status"], name: "index_products_on_active_and_approval_status"
    t.index ["category_id"], name: "index_products_on_category_id"
    t.index ["seller_id"], name: "index_products_on_seller_id"
    t.check_constraint "approval_status::text = ANY (ARRAY['pending'::character varying::text, 'approved'::character varying::text, 'rejected'::character varying::text])", name: "products_approval_status_valid"
  end

  create_table "public.users", force: :cascade do |t|
    t.text "bio"
    t.string "country"
    t.datetime "created_at", null: false
    t.string "email", null: false
    t.string "image_url"
    t.string "password_digest", null: false
    t.string "public_name"
    t.string "role", default: "customer", null: false
    t.string "specialty"
    t.datetime "updated_at", null: false
    t.index ["email"], name: "index_users_on_email", unique: true
  end

  add_foreign_key "public.active_storage_attachments", "public.active_storage_blobs", column: "blob_id"
  add_foreign_key "public.active_storage_variant_records", "public.active_storage_blobs", column: "blob_id"
  add_foreign_key "public.cart_items", "public.carts"
  add_foreign_key "public.cart_items", "public.products"
  add_foreign_key "public.cart_merges", "public.carts"
  add_foreign_key "public.carts", "public.users"
  add_foreign_key "public.order_items", "public.orders"
  add_foreign_key "public.order_items", "public.products"
  add_foreign_key "public.order_items", "public.users", column: "seller_id"
  add_foreign_key "public.orders", "public.users"
  add_foreign_key "public.products", "public.categories"
  add_foreign_key "public.products", "public.users", column: "seller_id"

end
