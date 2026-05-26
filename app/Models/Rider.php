<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Rider extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'name',
        'phone',
        'vehicle_type',
        'vehicle_number',
        'current_lat',
        'current_lng',
        'status',
    ];

    protected $casts = [
        'current_lat' => 'decimal:7',
        'current_lng' => 'decimal:7',
    ];

    public function deliveryAssignments()
    {
        return $this->hasMany(DeliveryAssignment::class);
    }
}