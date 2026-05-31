<?php

namespace Database\Seeders;

use App\Models\SystemSetting;
use Illuminate\Database\Seeder;

class SystemSettingSeeder extends Seeder
{
    public function run(): void
    {
        $settings = [
            ['general', 'app_name', 'Application Name', 'KhmerPOS', 'text', null, true, 1],
            ['general', 'company_name', 'Company Name', 'KhmerPOS Commerce', 'text', null, true, 2],
            ['general', 'currency_symbol', 'Currency Symbol', '$', 'text', null, true, 3],
            ['general', 'currency_code', 'Currency Code', 'USD', 'text', null, true, 4],
            ['general', 'timezone', 'Timezone', 'Asia/Phnom_Penh', 'text', null, false, 5],
            ['general', 'support_phone', 'Support Phone', '+85500000000', 'text', null, true, 6],
            ['general', 'support_email', 'Support Email', 'support@khmerpos.com', 'text', null, true, 7],

            ['pos', 'default_order_type', 'Default Order Type', 'dine_in', 'select', ['dine_in', 'takeaway', 'delivery'], false, 1],
            ['pos', 'default_table_label', 'Default Table Label', 'A1', 'text', null, false, 2],
            ['pos', 'allow_unpaid_orders', 'Allow Unpaid Orders', 'true', 'boolean', null, false, 3],
            ['pos', 'auto_complete_paid_order', 'Auto Complete Paid Order', 'true', 'boolean', null, false, 4],
            ['pos', 'tax_rate', 'Tax Rate %', '0', 'number', null, false, 5],

            ['payment', 'allow_cash', 'Allow Cash', 'true', 'boolean', null, false, 1],
            ['payment', 'allow_card', 'Allow Card', 'true', 'boolean', null, false, 2],
            ['payment', 'allow_bakong_qr', 'Allow Bakong QR', 'true', 'boolean', null, false, 3],
            ['payment', 'allow_wallet', 'Allow Wallet', 'true', 'boolean', null, false, 4],
            ['payment', 'default_payment_method', 'Default Payment Method', 'cash', 'select', ['cash', 'card', 'bakong_qr', 'wallet', 'unpaid'], false, 5],

            ['delivery', 'default_delivery_fee', 'Default Delivery Fee', '0', 'number', null, false, 1],
            ['delivery', 'auto_assign_rider', 'Auto Assign Rider', 'false', 'boolean', null, false, 2],
            ['delivery', 'delivery_radius_km', 'Delivery Radius KM', '5', 'number', null, false, 3],
            ['delivery', 'delivery_time_minutes', 'Estimated Delivery Minutes', '30', 'integer', null, false, 4],

            ['receipt', 'receipt_title', 'Receipt Title', 'KhmerPOS', 'text', null, true, 1],
            ['receipt', 'receipt_footer', 'Receipt Footer', 'Thank you for your order.', 'text', null, true, 2],
            ['receipt', 'show_customer_phone', 'Show Customer Phone', 'true', 'boolean', null, false, 3],
            ['receipt', 'show_cashier_name', 'Show Cashier Name', 'true', 'boolean', null, false, 4],

            ['inventory', 'default_low_stock_threshold', 'Default Low Stock Threshold', '5', 'number', null, false, 1],
            ['inventory', 'allow_negative_stock', 'Allow Negative Stock', 'false', 'boolean', null, false, 2],
            ['inventory', 'stock_costing_method', 'Stock Costing Method', 'fifo', 'select', ['fifo', 'average', 'manual'], false, 3],
        ];

        foreach ($settings as $item) {
            [$group, $key, $label, $value, $type, $options, $isPublic, $sortOrder] = $item;

            SystemSetting::updateOrCreate(
                [
                    'setting_group' => $group,
                    'setting_key' => $key,
                ],
                [
                    'label' => $label,
                    'setting_value' => $value,
                    'setting_type' => $type,
                    'options' => $options,
                    'is_public' => $isPublic,
                    'sort_order' => $sortOrder,
                ]
            );
        }
    }
}