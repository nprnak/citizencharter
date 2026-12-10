<?php

use App\Http\Controllers\Api\CharterServiceController;
use Illuminate\Support\Facades\Route;

// Public Citizen Charter endpoints
Route::get('/services', [CharterServiceController::class, 'index']);

// Protected Ward CMS endpoints (attach auth:sanctum or admin middleware)
Route::middleware(['auth:sanctum'])->prefix('admin')->group(function () {
    Route::post('/services', [CharterServiceController::class, 'store']);
    Route::put('/services/{sn}', [CharterServiceController::class, 'update']);
    Route::delete('/services/{sn}', [CharterServiceController::class, 'destroy']);
});
