# Nagarik Badapatra — Laravel + MySQL Backend Package

This directory contains the complete Laravel 11 + MySQL 8 backend artifacts generated for deployment on any PHP 8.2+ / MySQL server:

- `database/migrations/2026_01_01_000001_create_citizen_charter_tables.php` — InnoDB / `utf8mb4_unicode_ci` migration for `categories`, `charter_services`, `service_documents`, and `service_fee_options`
- `database/seeders/CitizenCharterSeeder.php` — Complete seeder with all 7 categories, 62 official Kathmandu Metropolitan City Ward services, 338 document items, and 35 fee tiers
- `app/Models/CharterModels.php` — Eloquent models & relationships
- `app/Http/Controllers/Api/CharterServiceController.php` — Public & CMS CRUD REST controller
- `routes/api.php` — Public and Sanctum-protected admin API routes

## Setup on a Laravel + MySQL Server

```bash
cp .env.example .env
php artisan key:generate
php artisan migrate
php artisan db:seed --class=CitizenCharterSeeder
```

You can also export any live CMS edits directly as a refreshed `CitizenCharterSeeder.php` from the **Admin CMS -> Seeder & Laravel Export** tab in the hosted app.
