<?php

namespace App\Services;

class QrisService
{
    /**
     * Convert a static EMVCo QRIS payload into a dynamic QRIS payload with a fixed transaction amount.
     */
    public function generateDynamic(string $staticPayload, float|int $amount): string
    {
        $cleanPayload = trim($staticPayload);
        if ($cleanPayload === '') {
            return '';
        }

        $tags = $this->parseTlv($cleanPayload);
        unset($tags['63']);

        // Tag 01 = Point of Initiation Method: '12' indicates dynamic QRIS.
        $tags['01'] = '12';
        // Tag 54 = Transaction Amount (integer Rupiah string).
        $tags['54'] = (string) (int) round((float) $amount);

        ksort($tags, SORT_STRING);

        $body = '';
        foreach ($tags as $tag => $value) {
            $length = str_pad((string) strlen($value), 2, '0', STR_PAD_LEFT);
            $body .= $tag.$length.$value;
        }

        $bodyWithCrcTag = $body.'6304';

        return $bodyWithCrcTag.$this->crc16Ccitt($bodyWithCrcTag);
    }

    /**
     * Extract an integer Rupiah amount from a GoPay Merchant notification text.
     */
    public function extractAmountFromText(string $text): ?int
    {
        if (preg_match('/(?:rp|idr)\.?\s*([0-9][0-9.,]*)/i', $text, $matches)) {
            $normalized = preg_replace('/[.,]00$/', '', $matches[1]);
            $digits = preg_replace('/[^0-9]/', '', (string) $normalized);
            if ($digits !== '') {
                return (int) $digits;
            }
        }

        return null;
    }

    /**
     * @return array<string, string>
     */
    private function parseTlv(string $payload): array
    {
        $tags = [];
        $offset = 0;
        $totalLength = strlen($payload);

        while ($offset + 4 <= $totalLength) {
            $tag = substr($payload, $offset, 2);
            $lengthStr = substr($payload, $offset + 2, 2);
            if (! ctype_digit($lengthStr)) {
                break;
            }

            $length = (int) $lengthStr;
            $valueStart = $offset + 4;
            if ($valueStart + $length > $totalLength) {
                break;
            }

            $tags[$tag] = substr($payload, $valueStart, $length);
            $offset = $valueStart + $length;
        }

        return $tags;
    }

    private function crc16Ccitt(string $data): string
    {
        $crc = 0xFFFF;
        $length = strlen($data);

        for ($i = 0; $i < $length; $i++) {
            $crc ^= ord($data[$i]) << 8;
            for ($bit = 0; $bit < 8; $bit++) {
                if (($crc & 0x8000) !== 0) {
                    $crc = (($crc << 1) ^ 0x1021) & 0xFFFF;
                } else {
                    $crc = ($crc << 1) & 0xFFFF;
                }
            }
        }

        return strtoupper(str_pad(dechex($crc), 4, '0', STR_PAD_LEFT));
    }
}
