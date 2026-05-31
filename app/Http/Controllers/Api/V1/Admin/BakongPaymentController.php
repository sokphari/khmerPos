<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use KHQR\BakongKHQR;
use KHQR\Helpers\KHQRData;
use KHQR\Models\IndividualInfo;
use Throwable;

class BakongPaymentController extends Controller
{
    public function generateQr(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'amount' => ['required', 'numeric', 'min:0.01'],
            'bill_number' => ['nullable', 'string', 'max:50'],
        ]);

        $accountId = trim((string) config('bakong.account_id'));
        $currency = strtoupper(trim((string) config('bakong.currency', 'KHR')));

        if ($accountId === '') {
            return response()->json([
                'success' => false,
                'message' => 'Bakong account is not configured. Please set BAKONG_ACCOUNT_ID in .env.',
                'data' => null,
            ], 422);
        }

        if (!in_array($currency, ['KHR', 'USD'], true)) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid BAKONG_CURRENCY. Use KHR or USD only.',
                'data' => [
                    'current_currency' => $currency,
                ],
            ], 422);
        }

        $currencyCode = $currency === 'KHR'
            ? KHQRData::CURRENCY_KHR
            : KHQRData::CURRENCY_USD;

        $amount = (float) $validated['amount'];

        if ($currency === 'KHR') {
            $amount = (int) round($amount);

            if ($amount < 1) {
                $amount = 1;
            }
        } else {
            $amount = round($amount, 2);
        }

        try {
            $billNumber = $validated['bill_number']
                ?: ('POS' . now()->format('YmdHis') . Str::upper(Str::random(3)));

            $individualInfo = new IndividualInfo(
                bakongAccountID: $accountId,
                merchantName: strtoupper((string) config('bakong.merchant_name', 'NAT SOKPHARI')),
                merchantCity: strtoupper((string) config('bakong.merchant_city', 'PHNOM PENH')),
                currency: $currencyCode,
                amount: $amount,
                billNumber: $billNumber
            );

            $response = BakongKHQR::generateIndividual($individualInfo);
            $data = $response->data ?? null;

            if (!$data || empty($data['qr'])) {
                return response()->json([
                    'success' => false,
                    'message' => 'Unable to generate Bakong KHQR.',
                    'data' => [
                        'raw_response' => $response,
                    ],
                ], 422);
            }

            $createdAtMs = (int) floor(microtime(true) * 1000);
            $expireSeconds = max(60, (int) config('bakong.qr_expire_seconds', 600));
            $expireAtMs = $createdAtMs + ($expireSeconds * 1000);

            $qr = $this->injectDynamicExpiration($data['qr'], $createdAtMs, $expireAtMs);
            $md5 = md5($qr);

            return response()->json([
                'success' => true,
                'message' => 'Bakong KHQR generated successfully.',
                'data' => [
                    'qr' => $qr,
                    'md5' => $md5,
                    'amount' => $amount,
                    'currency' => $currency,
                    'bill_number' => $billNumber,
                    'merchant_name' => config('bakong.merchant_name'),
                    'merchant_city' => config('bakong.merchant_city'),
                    'generated_at' => now()->toIso8601String(),
                    'expires_at_ms' => $expireAtMs,
                    'expires_hint_seconds' => $expireSeconds,
                ],
            ]);
        } catch (Throwable $exception) {
            return response()->json([
                'success' => false,
                'message' => 'Bakong KHQR generation failed: ' . $exception->getMessage(),
                'data' => null,
            ], 500);
        }
    }

    public function checkPayment(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'md5' => ['required', 'string'],
        ]);

        $token = trim((string) config('bakong.token'));

        if ($token === '') {
            return response()->json([
                'success' => false,
                'message' => 'Bakong token is not configured. Add BAKONG_TOKEN in .env to check payment status automatically.',
                'data' => null,
            ], 422);
        }

        try {
            $bakongKhqr = new BakongKHQR($token);
            $response = $bakongKhqr->checkTransactionByMD5($validated['md5']);

            return response()->json([
                'success' => true,
                'message' => 'Bakong payment status checked.',
                'data' => [
                    'response' => $response,
                ],
            ]);
        } catch (Throwable $exception) {
            return response()->json([
                'success' => false,
                'message' => 'Bakong payment check failed: ' . $exception->getMessage(),
                'data' => null,
            ], 500);
        }
    }

    private function injectDynamicExpiration(string $qr, int $createdAtMs, int $expireAtMs): string
    {
        $payloadWithoutCrc = $this->removeCrc($qr);

        $timestampValue =
            $this->buildTag('00', (string) $createdAtMs) .
            $this->buildTag('01', (string) $expireAtMs);

        $updatedPayload = $this->replaceOrAppendTopLevelTag(
            $payloadWithoutCrc,
            '99',
            $timestampValue
        );

        return $this->appendCrc($updatedPayload);
    }

    private function removeCrc(string $qr): string
    {
        if (strlen($qr) >= 8 && substr($qr, -8, 4) === '6304') {
            return substr($qr, 0, -8);
        }

        return $qr;
    }

    private function replaceOrAppendTopLevelTag(string $payload, string $targetTag, string $targetValue): string
    {
        $offset = 0;
        $length = strlen($payload);
        $result = '';
        $replaced = false;

        while ($offset + 4 <= $length) {
            $tag = substr($payload, $offset, 2);
            $valueLength = (int) substr($payload, $offset + 2, 2);
            $fullLength = 4 + $valueLength;

            if ($offset + $fullLength > $length) {
                break;
            }

            $fullTag = substr($payload, $offset, $fullLength);

            if ($tag === $targetTag) {
                $result .= $this->buildTag($targetTag, $targetValue);
                $replaced = true;
            } else {
                $result .= $fullTag;
            }

            $offset += $fullLength;
        }

        if ($offset < $length) {
            $result .= substr($payload, $offset);
        }

        if (!$replaced) {
            $result .= $this->buildTag($targetTag, $targetValue);
        }

        return $result;
    }

    private function buildTag(string $tag, string $value): string
    {
        return $tag . str_pad((string) strlen($value), 2, '0', STR_PAD_LEFT) . $value;
    }

    private function appendCrc(string $payloadWithoutCrc): string
    {
        $payloadForCrc = $payloadWithoutCrc . '6304';
        $crc = strtoupper(str_pad(dechex($this->crc16CcittFalse($payloadForCrc)), 4, '0', STR_PAD_LEFT));

        return $payloadForCrc . $crc;
    }

    private function crc16CcittFalse(string $payload): int
    {
        $crc = 0xFFFF;
        $length = strlen($payload);

        for ($i = 0; $i < $length; $i++) {
            $crc ^= ord($payload[$i]) << 8;

            for ($bit = 0; $bit < 8; $bit++) {
                if (($crc & 0x8000) !== 0) {
                    $crc = (($crc << 1) ^ 0x1021) & 0xFFFF;
                } else {
                    $crc = ($crc << 1) & 0xFFFF;
                }
            }
        }

        return $crc & 0xFFFF;
    }
}