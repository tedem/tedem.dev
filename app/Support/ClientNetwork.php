<?php

declare(strict_types=1);

namespace App\Support;

use Illuminate\Http\Request;

/**
 * Whom a rate limit counts. An IPv4 address stands for one connection. With IPv6, every
 * connection gets a whole /64 network and can send each request from another address in it,
 * so the network is counted, not the address.
 */
final class ClientNetwork
{
    public static function of(Request $request): string
    {
        return self::fromAddress((string) $request->ip());
    }

    public static function fromAddress(string $address): string
    {
        if (filter_var($address, FILTER_VALIDATE_IP, FILTER_FLAG_IPV6) === false) {
            return $address;
        }

        // Eight groups of 16 bits, counted from 1.
        $groups = (array) unpack('n8', (string) inet_pton($address));

        // An IPv4 address written as an IPv6 one (::ffff:192.0.2.1).
        if (array_slice($groups, 0, 6) === [0, 0, 0, 0, 0, 0xFFFF]) {
            return (string) inet_ntop(pack('n2', $groups[7], $groups[8]));
        }

        return inet_ntop(pack('n8', $groups[1], $groups[2], $groups[3], $groups[4], 0, 0, 0, 0)).'/64';
    }
}
