<?php

return [
    'account_id' => env('BAKONG_ACCOUNT_ID', ''),
    'merchant_name' => env('BAKONG_MERCHANT_NAME', 'KhmerPOS'),
    'merchant_city' => env('BAKONG_MERCHANT_CITY', 'PHNOM PENH'),
    'currency' => env('BAKONG_CURRENCY', 'KHR'),
    'token' => env('BAKONG_TOKEN', ''),
    'qr_expire_seconds' => (int) env('BAKONG_QR_EXPIRE_SECONDS', 600),
];