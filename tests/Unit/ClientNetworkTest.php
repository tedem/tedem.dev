<?php

declare(strict_types=1);

use App\Support\ClientNetwork;

test('an address counts as its connection', function (string $address, string $network): void {
    expect(ClientNetwork::fromAddress($address))->toBe($network);
})->with([
    'IPv4' => ['203.0.113.7', '203.0.113.7'],
    'IPv4 written as IPv6' => ['::ffff:203.0.113.7', '203.0.113.7'],
    'IPv6' => ['2001:db8:1:2:aaaa:bbbb:cccc:dddd', '2001:db8:1:2::/64'],
    'another one in the same network' => ['2001:db8:1:2::1', '2001:db8:1:2::/64'],
    'the network beside it' => ['2001:db8:1:3::1', '2001:db8:1:3::/64'],
    'none' => ['', ''],
]);

test('the wider network holds many of them', function (string $address, string $network): void {
    expect(ClientNetwork::fromAddress($address, 48))->toBe($network);
})->with([
    'IPv4' => ['203.0.113.7', '203.0.113.7'],
    'IPv6' => ['2001:db8:1:2::1', '2001:db8:1::/48'],
    'the network beside it' => ['2001:db8:1:3::1', '2001:db8:1::/48'],
]);
