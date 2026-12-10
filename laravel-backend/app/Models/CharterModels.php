<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Category extends Model
{
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id',
        'label_ne',
        'label_en',
        'description_ne',
        'description_en',
        'sort_order',
    ];

    public function services(): HasMany
    {
        return $this->hasMany(CharterService::class, 'category_id')->orderBy('sn');
    }
}

class CharterService extends Model
{
    protected $fillable = [
        'sn',
        'slug',
        'category_id',
        'title_ne',
        'title_en',
        'summary_ne',
        'summary_en',
        'fee_ne',
        'fee_en',
        'is_free',
        'valuation_rate_per_thousand',
        'time_ne',
        'time_en',
        'officer_ne',
        'officer_en',
        'online_portal_url',
        'keywords',
        'friendly_tip_ne',
        'friendly_tip_en',
        'is_published',
    ];

    protected $casts = [
        'is_free' => 'boolean',
        'valuation_rate_per_thousand' => 'boolean',
        'keywords' => 'array',
        'is_published' => 'boolean',
    ];

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class, 'category_id');
    }

    public function documents(): HasMany
    {
        return $this->hasMany(ServiceDocument::class)->orderBy('sort_order');
    }

    public function feeOptions(): HasMany
    {
        return $this->hasMany(ServiceFeeOption::class)->orderBy('sort_order');
    }
}

class ServiceDocument extends Model
{
    public $timestamps = false;

    protected $fillable = ['charter_service_id', 'sort_order', 'title_ne', 'title_en'];
}

class ServiceFeeOption extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'charter_service_id',
        'sort_order',
        'label_ne',
        'label_en',
        'amount_ne',
        'amount_en',
    ];
}
