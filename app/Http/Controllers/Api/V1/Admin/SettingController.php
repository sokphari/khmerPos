<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\SystemSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Validation\ValidationException;

class SettingController extends Controller
{
    public function index(): JsonResponse
    {
        $this->ensureDefaultSettings();

        $settings = SystemSetting::orderBy('setting_group')
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get()
            ->groupBy('setting_group')
            ->map(function ($items) {
                return $items->map(function (SystemSetting $setting) {
                    return [
                        'id' => $setting->id,
                        'group' => $setting->setting_group,
                        'key' => $setting->setting_key,
                        'label' => $setting->label,
                        'value' => $setting->typed_value,
                        'raw_value' => $setting->setting_value,
                        'type' => $setting->setting_type,
                        'options' => $setting->options,
                        'is_public' => $setting->is_public,
                        'sort_order' => $setting->sort_order,
                    ];
                })->values();
            });

        return response()->json([
            'success' => true,
            'message' => 'Settings loaded successfully.',
            'data' => [
                'settings' => $settings,
            ],
        ]);
    }

    public function updateGroup(Request $request, string $group): JsonResponse
    {
        $this->ensureDefaultSettings();

        $payload = $request->validate([
            'settings' => ['required', 'array'],
        ]);

        $existingSettings = SystemSetting::where('setting_group', $group)->get();

        if ($existingSettings->isEmpty()) {
            throw ValidationException::withMessages([
                'group' => ['Setting group not found.'],
            ]);
        }

        foreach ($existingSettings as $setting) {
            if (!array_key_exists($setting->setting_key, $payload['settings'])) {
                continue;
            }

            $value = $payload['settings'][$setting->setting_key];

            $setting->update([
                'setting_value' => $this->normalizeValue($setting->setting_type, $value),
            ]);
        }

        return response()->json([
            'success' => true,
            'message' => 'Settings updated successfully.',
            'data' => [
                'group' => $group,
            ],
        ]);
    }

    public function publicSettings(): JsonResponse
    {
        $this->ensureDefaultSettings();

        $settings = SystemSetting::where('is_public', true)
            ->orderBy('setting_group')
            ->orderBy('sort_order')
            ->get()
            ->groupBy('setting_group')
            ->map(function ($items) {
                return $items->mapWithKeys(function (SystemSetting $setting) {
                    return [
                        $setting->setting_key => $setting->typed_value,
                    ];
                });
            });

        return response()->json([
            'success' => true,
            'message' => 'Public settings loaded successfully.',
            'data' => [
                'settings' => $settings,
            ],
        ]);
    }

    private function normalizeValue(string $type, mixed $value): ?string
    {
        if ($value === null) {
            return null;
        }

        return match ($type) {
            'boolean' => $value ? 'true' : 'false',
            'json' => json_encode($value),
            default => (string) $value,
        };
    }

    private function ensureDefaultSettings(): void
    {
        if (SystemSetting::count() === 0) {
            Artisan::call('db:seed', [
                '--class' => 'SystemSettingSeeder',
                '--force' => true,
            ]);
        }
    }
}