<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SystemSetting extends Model
{
    use HasFactory;

    protected $fillable = [
        'setting_group',
        'setting_key',
        'label',
        'setting_value',
        'setting_type',
        'options',
        'is_public',
        'sort_order',
    ];

    protected $casts = [
        'is_public' => 'boolean',
        'sort_order' => 'integer',
        'options' => 'array',
    ];

    public function getTypedValueAttribute()
    {
        return match ($this->setting_type) {
            'number' => is_numeric($this->setting_value) ? (float) $this->setting_value : 0,
            'integer' => is_numeric($this->setting_value) ? (int) $this->setting_value : 0,
            'boolean' => filter_var($this->setting_value, FILTER_VALIDATE_BOOLEAN),
            'json' => $this->setting_value ? json_decode($this->setting_value, true) : null,
            default => $this->setting_value,
        };
    }
}