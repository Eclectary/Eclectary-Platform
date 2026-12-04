class AddMarketplaceFilterAttributes < ActiveRecord::Migration[8.1]
  def change
    add_column :products, :materials, :text, array: true, default: [], null: false
    add_column :products, :colors, :text, array: true, default: [], null: false
    add_column :products, :personalizable, :boolean, default: false, null: false
    add_column :products, :made_to_order, :boolean, default: false, null: false
    add_column :users, :country, :string
  end
end
