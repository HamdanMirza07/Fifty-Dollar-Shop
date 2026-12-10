<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store, no-cache, must-revalidate');

$baseUrl = 'https://glassy-cornflowerblue-meerkat-95.hostingersite.com/wp-json/wc/store/v1/';

function fetchStoreJson(string $url): array {
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 20,
            CURLOPT_SSL_VERIFYPEER => true,
            CURLOPT_SSL_VERIFYHOST => 2,
            CURLOPT_HTTPHEADER => [
                'Accept: application/json',
                'User-Agent: FiftyDollarShop-PHP-Relay/1.0',
            ],
        ]);
        $body = curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        if ($body === false || $status < 200 || $status >= 300) {
            return ['ok' => false, 'data' => []];
        }
        $decoded = json_decode($body, true);
        return is_array($decoded) ? ['ok' => true, 'data' => $decoded] : ['ok' => false, 'data' => []];
    }

    $context = stream_context_create([
        'http' => [
            'method' => 'GET',
            'timeout' => 20,
            'header' => "Accept: application/json\r\nUser-Agent: FiftyDollarShop-PHP-Relay/1.0\r\n",
        ],
        'ssl' => [
            'verify_peer' => true,
            'verify_peer_name' => true,
        ],
    ]);
    $body = @file_get_contents($url, false, $context);
    if ($body === false) {
        return ['ok' => false, 'data' => []];
    }
    $decoded = json_decode($body, true);
    return is_array($decoded) ? ['ok' => true, 'data' => $decoded] : ['ok' => false, 'data' => []];
}

$catsRes = fetchStoreJson($baseUrl . 'products/categories?per_page=100');
$prodsRes = fetchStoreJson($baseUrl . 'products?per_page=100');

if (!$prodsRes['ok']) {
    http_response_code(502);
    echo json_encode([
        'ok' => false,
        'error' => 'Unable to reach WooCommerce Store API.',
        'rawCategories' => [],
        'rawProducts' => [],
    ]);
    exit;
}

echo json_encode([
    'ok' => true,
    'rawCategories' => $catsRes['ok'] ? $catsRes['data'] : [],
    'rawProducts' => $prodsRes['data'],
]);
