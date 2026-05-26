<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('customers')) {
            Schema::create('customers', function (Blueprint $table) {
                $table->id();
                $table->string('name')->nullable();
                $table->string('phone')->nullable()->unique();
                $table->string('email')->nullable()->unique();
                $table->text('address')->nullable();
                $table->integer('loyalty_points')->default(0);
                $table->decimal('total_spent', 12, 2)->default(0);
                $table->unsignedInteger('total_orders')->default(0);
                $table->string('status')->default('active');
                $table->timestamps();
                $table->softDeletes();

                $table->index(['status']);
                $table->index(['created_at']);
            });
        }

        if (Schema::hasTable('orders') && !Schema::hasColumn('orders', 'customer_id')) {
            Schema::table('orders', function (Blueprint $table) {
                $table->foreignId('customer_id')
                    ->nullable()
                    ->after('created_by')
                    ->constrained('customers')
                    ->nullOnDelete();

                $table->index('customer_id');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('orders') && Schema::hasColumn('orders', 'customer_id')) {
            Schema::table('orders', function (Blueprint $table) {
                $table->dropConstrainedForeignId('customer_id');
            });
        }

        Schema::dropIfExists('customers');
    }
};