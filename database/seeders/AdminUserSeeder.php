<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;

class AdminUserSeeder extends Seeder
{
    public function run(): void
    {
        $payload = [];

        if (Schema::hasColumn('users', 'name')) {
            $payload['name'] = 'KhmerPOS Admin';
        }

        if (Schema::hasColumn('users', 'first_name')) {
            $payload['first_name'] = 'KhmerPOS';
        }

        if (Schema::hasColumn('users', 'last_name')) {
            $payload['last_name'] = 'Admin';
        }

        if (Schema::hasColumn('users', 'username')) {
            $payload['username'] = 'admin';
        }

        if (Schema::hasColumn('users', 'email')) {
            $payload['email'] = 'admin@khmerpos.com';
        }

        if (Schema::hasColumn('users', 'phone')) {
            $payload['phone'] = '010000000';
        }

        if (Schema::hasColumn('users', 'password')) {
            $payload['password'] = Hash::make('password');
        }

        if (Schema::hasColumn('users', 'role')) {
            $payload['role'] = 'super_admin';
        }

        if (Schema::hasColumn('users', 'status')) {
            $payload['status'] = 'active';
        }

        if (Schema::hasColumn('users', 'email_verified_at')) {
            $payload['email_verified_at'] = now();
        }

        if (Schema::hasColumn('users', 'created_at')) {
            $payload['created_at'] = now();
        }

        if (Schema::hasColumn('users', 'updated_at')) {
            $payload['updated_at'] = now();
        }

        DB::table('users')->updateOrInsert(
            ['email' => 'admin@khmerpos.com'],
            $payload
        );
    }
}