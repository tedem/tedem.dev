<?php

declare(strict_types=1);

namespace App\Support;

use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Date;
use OpenSSLCertificate;

/**
 * The certificate this server itself shows. Visitors, and with them every uptime monitor, see
 * Cloudflare's instead, so it could expire unnoticed until Cloudflare answers with error 526.
 */
final readonly class ServerCertificate
{
    /** Seconds; nginx is on the same machine. */
    private const int TIMEOUT = 3;

    public function __construct(private string $address = '127.0.0.1:443') {}

    /** When the certificate for the host runs out; null when nothing shows one for it. */
    public function expiresAt(string $host): ?CarbonImmutable
    {
        // Only read, not trusted: An expired one has to be seen too.
        $context = stream_context_create(['ssl' => [
            'peer_name' => $host,
            'verify_peer' => false,
            'verify_peer_name' => false,
            'capture_peer_cert' => true,
        ]]);

        $connection = rescue(
            fn () => stream_socket_client('ssl://'.$this->address, timeout: self::TIMEOUT, context: $context),
            report: false,
        );

        if (! is_resource($connection)) {
            return null;
        }

        $certificate = stream_context_get_params($connection)['options']['ssl']['peer_certificate'] ?? null;
        fclose($connection);

        $details = $certificate instanceof OpenSSLCertificate ? openssl_x509_parse($certificate) : false;

        // For a name it doesn't know, the server shows the certificate of its default site.
        if ($details === false || ! in_array('DNS:'.$host, explode(', ', $details['extensions']['subjectAltName'] ?? ''), true)) {
            return null;
        }

        return Date::createFromTimestamp($details['validTo_time_t'])->toImmutable();
    }
}
