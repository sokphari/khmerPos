<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('vendors')) {
            Schema::create('vendors', function (Blueprint $table) {
                $table->id();
                $table->foreignId('business_id')->nullable()->constrained('businesses')->nullOnDelete();
                $table->foreignId('branch_id')->nullable()->constrained('branches')->nullOnDelete();
                $table->string('store_name');
                $table->string('owner_name')->nullable();
                $table->string('slug')->unique();
                $table->string('phone')->nullable()->unique();
                $table->string('email')->nullable()->unique();
                $table->string('store_type')->default('restaurant');
                $table->decimal('commission_rate', 5, 2)->default(0);
                $table->string('status')->default('pending');
                $table->text('address')->nullable();
                $table->string('logo_url')->nullable();
                $table->string('cover_url')->nullable();
                $table->text('notes')->nullable();
                $table->timestamp('approved_at')->nullable();
                $table->text('rejected_reason')->nullable();
                $table->timestamps();
                $table->softDeletes();

                $table->index(['status', 'store_type']);
                $table->index(['business_id', 'branch_id']);
            });
        }

        if (!Schema::hasTable('vendor_documents')) {
            Schema::create('vendor_documents', function (Blueprint $table) {
                $table->id();
                $table->foreignId('vendor_id')->constrained('vendors')->cascadeOnDelete();
                $table->string('document_type');
                $table->string('file_url');
                $table->string('status')->default('pending');
                $table->text('notes')->nullable();
                $table->timestamps();

                $table->index(['vendor_id', 'status']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('vendor_documents');
        Schema::dropIfExists('vendors');
    }
};