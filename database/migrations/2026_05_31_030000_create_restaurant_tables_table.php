<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('restaurant_tables')) {
            Schema::create('restaurant_tables', function (Blueprint $table) {
                $table->id();
                $table->foreignId('branch_id')->nullable()->constrained('branches')->nullOnDelete();
                $table->foreignId('current_order_id')->nullable()->constrained('orders')->nullOnDelete();
                $table->string('table_code');
                $table->string('table_name');
                $table->string('area')->nullable();
                $table->unsignedInteger('capacity')->default(4);
                $table->string('status')->default('available');
                $table->timestamp('occupied_at')->nullable();
                $table->text('notes')->nullable();
                $table->timestamps();
                $table->softDeletes();

                $table->unique(['branch_id', 'table_code'], 'restaurant_tables_branch_code_unique');
                $table->index(['branch_id', 'status']);
                $table->index('status');
            });
        }

        if (Schema::hasTable('orders') && !Schema::hasColumn('orders', 'restaurant_table_id')) {
            Schema::table('orders', function (Blueprint $table) {
                $table->foreignId('restaurant_table_id')
                    ->nullable()
                    ->after('customer_id')
                    ->constrained('restaurant_tables')
                    ->nullOnDelete();

                $table->index('restaurant_table_id');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('orders') && Schema::hasColumn('orders', 'restaurant_table_id')) {
            Schema::table('orders', function (Blueprint $table) {
                $table->dropConstrainedForeignId('restaurant_table_id');
            });
        }

        Schema::dropIfExists('restaurant_tables');
    }
};