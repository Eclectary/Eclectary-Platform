class AddIntentionsToProducts < ActiveRecord::Migration[7.2]
  def change
    add_column :products, :intentions, :text,
               array: true,
               default: [],
               null: false
  end
end