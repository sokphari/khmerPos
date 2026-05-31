<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class RestaurantTable extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'branch_id',
        'current_order_id',
        'table_code',
        'table_name',
        'area',
        'capacity',
        'status',
        'occupied_at',
        'notes',
    ];

    protected $casts = [
        'capacity' => 'integer',
        'occupied_at' => 'datetime',
    ];

    public function branch()
    {
        return $this->belongsTo(Branch::class);
    }

    public function currentOrder()
    {
        return $this->belongsTo(Order::class, 'current_order_id');
    }

    public function orders()
    {
        return $this->hasMany(Order::class, 'restaurant_table_id');
    }
}