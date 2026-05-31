<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('system_settings')) {
            Schema::create('system_settings', function (Blueprint $table) {
                $table->id();
                $table->string('setting_group');
                $table->string('setting_key');
                $table->string('label');
                $table->text('setting_value')->nullable();
                $table->string('setting_type')->default('text');
                $table->text('options')->nullable();
                $table->boolean('is_public')->default(false);
                $table->integer('sort_order')->default(0);
                $table->timestamps();

                $table->unique(['setting_group', 'setting_key'], 'system_settings_group_key_unique');
                $table->index(['setting_group', 'sort_order'], 'system_settings_group_sort_index');
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('system_settings');
    }
};