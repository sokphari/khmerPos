<?php

namespace Database\Seeders;

use App\Models\Branch;
use App\Models\Business;
use App\Models\Category;
use App\Models\InventoryStock;
use App\Models\Product;
use App\Models\ProductVariant;
use Illuminate\Database\Seeder;

class DemoCommerceSeeder extends Seeder
{
    public function run(): void
    {
        $business = Business::updateOrCreate(
            ['slug' => 'khmerpos-demo'],
            [
                'name' => 'KhmerPOS Demo Restaurant',
                'phone' => '+85510000000',
                'email' => 'demo@khmerpos.com',
                'address' => 'Phnom Penh, Cambodia',
                'status' => 'active',
            ]
        );

        $branch = Branch::updateOrCreate(
            [
                'business_id' => $business->id,
                'name' => 'Main Branch',
            ],
            [
                'city' => 'Phnom Penh',
                'phone' => '+85510000001',
                'address' => 'Main demo branch',
                'status' => 'active',
            ]
        );

        $food = Category::updateOrCreate(
            [
                'business_id' => $business->id,
                'slug' => 'food',
            ],
            [
                'name' => 'Food',
                'sort_order' => 1,
                'status' => 'active',
            ]
        );

        $drinks = Category::updateOrCreate(
            [
                'business_id' => $business->id,
                'slug' => 'drinks',
            ],
            [
                'name' => 'Drinks',
                'sort_order' => 2,
                'status' => 'active',
            ]
        );

        $friedRice = Product::updateOrCreate(
            ['sku' => 'FOOD-FRIED-RICE'],
            [
                'business_id' => $business->id,
                'branch_id' => $branch->id,
                'category_id' => $food->id,
                'name' => 'Fried Rice',
                'price' => 3.50,
                'cost_price' => 1.50,
                'description' => 'Demo fried rice product for POS.',
                'is_available' => true,
                'status' => 'active',
            ]
        );

        ProductVariant::updateOrCreate(
            [
                'product_id' => $friedRice->id,
                'name' => 'Regular',
            ],
            [
                'sku' => 'FOOD-FRIED-RICE-REG',
                'price' => 3.50,
                'stock_tracking' => true,
                'status' => 'active',
            ]
        );

        InventoryStock::updateOrCreate(
            [
                'business_id' => $business->id,
                'branch_id' => $branch->id,
                'product_id' => $friedRice->id,
                'product_variant_id' => null,
            ],
            [
                'available_qty' => 50,
                'reserved_qty' => 0,
                'low_stock_threshold' => 5,
                'stock_status' => 'in_stock',
            ]
        );

        $coffee = Product::updateOrCreate(
            ['sku' => 'DRINK-ICED-COFFEE'],
            [
                'business_id' => $business->id,
                'branch_id' => $branch->id,
                'category_id' => $drinks->id,
                'name' => 'Iced Coffee',
                'price' => 1.50,
                'cost_price' => 0.50,
                'description' => 'Demo iced coffee product for POS.',
                'is_available' => true,
                'status' => 'active',
            ]
        );

        ProductVariant::updateOrCreate(
            [
                'product_id' => $coffee->id,
                'name' => 'Regular',
            ],
            [
                'sku' => 'DRINK-ICED-COFFEE-REG',
                'price' => 1.50,
                'stock_tracking' => true,
                'status' => 'active',
            ]
        );

        InventoryStock::updateOrCreate(
            [
                'business_id' => $business->id,
                'branch_id' => $branch->id,
                'product_id' => $coffee->id,
                'product_variant_id' => null,
            ],
            [
                'available_qty' => 100,
                'reserved_qty' => 0,
                'low_stock_threshold' => 10,
                'stock_status' => 'in_stock',
            ]
        );
    }
}