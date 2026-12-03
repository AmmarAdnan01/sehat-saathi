# Sehat Saathi API

Laravel 13 / Sanctum account backend. See the workspace README and `../docs/API.md` for setup and API contracts; `../docs/DEPLOYMENT.md` covers cPanel packaging and deployment.

```sh
composer install
php artisan migrate
php artisan serve
php artisan test
```

Use `.env.example` for local development, `.env.production.example` for hosting. The dependency lock targets PHP 8.3 compatibility. Never deploy local `.env`, SQLite files or logs.
