<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('categories', function (Blueprint $table) {
            $table->engine = 'InnoDB';
            $table->charset = 'utf8mb4';
            $table->collation = 'utf8mb4_unicode_ci';

            $table->string('id', 64)->primary();
            $table->string('label_ne');
            $table->string('label_en');
            $table->text('description_ne');
            $table->text('description_en');
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::create('charter_services', function (Blueprint $table) {
            $table->engine = 'InnoDB';
            $table->charset = 'utf8mb4';
            $table->collation = 'utf8mb4_unicode_ci';

            $table->id();
            $table->unsignedInteger('sn')->unique();
            $table->string('slug', 160)->unique();
            $table->string('category_id', 64);
            $table->string('title_ne');
            $table->string('title_en');
            $table->text('summary_ne');
            $table->text('summary_en');
            $table->string('fee_ne');
            $table->string('fee_en');
            $table->boolean('is_free')->default(false)->index();
            $table->boolean('valuation_rate_per_thousand')->default(false);
            $table->string('time_ne');
            $table->string('time_en');
            $table->string('officer_ne');
            $table->string('officer_en');
            $table->string('online_portal_url')->nullable();
            $table->json('keywords')->nullable();
            $table->text('friendly_tip_ne')->nullable();
            $table->text('friendly_tip_en')->nullable();
            $table->boolean('is_published')->default(true)->index();
            $table->timestamps();

            $table->foreign('category_id')
                ->references('id')
                ->on('categories')
                ->cascadeOnUpdate()
                ->restrictOnDelete();
        });

        Schema::create('service_documents', function (Blueprint $table) {
            $table->engine = 'InnoDB';
            $table->charset = 'utf8mb4';
            $table->collation = 'utf8mb4_unicode_ci';

            $table->id();
            $table->foreignId('charter_service_id')->constrained('charter_services')->cascadeOnDelete();
            $table->unsignedInteger('sort_order')->default(0);
            $table->text('title_ne');
            $table->text('title_en');
        });

        Schema::create('service_fee_options', function (Blueprint $table) {
            $table->engine = 'InnoDB';
            $table->charset = 'utf8mb4';
            $table->collation = 'utf8mb4_unicode_ci';

            $table->id();
            $table->foreignId('charter_service_id')->constrained('charter_services')->cascadeOnDelete();
            $table->unsignedInteger('sort_order')->default(0);
            $table->string('label_ne');
            $table->string('label_en');
            $table->string('amount_ne');
            $table->string('amount_en');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('service_fee_options');
        Schema::dropIfExists('service_documents');
        Schema::dropIfExists('charter_services');
        Schema::dropIfExists('categories');
    }
};
