<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('expenses')) {
            Schema::create('expenses', function (Blueprint $table) {
                $table->id();
                $table->foreignId('business_id')->nullable()->constrained('businesses')->nullOnDelete();
                $table->foreignId('branch_id')->nullable()->constrained('branches')->nullOnDelete();
                $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
                $table->string('expense_number')->unique();
                $table->string('title');
                $table->string('category')->default('general');
                $table->decimal('amount', 12, 2)->default(0);
                $table->string('payment_method')->default('cash');
                $table->string('status')->default('paid');
                $table->date('expense_date');
                $table->string('vendor_name')->nullable();
                $table->string('reference')->nullable();
                $table->text('notes')->nullable();
                $table->timestamps();
                $table->softDeletes();

                $table->index(['business_id', 'branch_id']);
                $table->index(['category', 'status']);
                $table->index('expense_date');
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('expenses');
    }
};