<?php

declare(strict_types=1);

use App\Support\ServerCertificate;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Inertia\Ssr\SsrErrorType;
use Inertia\Ssr\SsrRenderFailed;
use Symfony\Component\Mailer\Transport\Smtp\EsmtpTransport;
use Symfony\Component\Mailer\Transport\Smtp\Stream\SocketStream;

/**
 * A server on this machine that shows a certificate for tedem.dev, valid for the given number of
 * days, to whoever connects first. Returns its address.
 */
function serveCertificate(int $days): string
{
    $folder = storage_path('framework/testing/certificate');
    File::ensureDirectoryExists($folder);
    File::put($folder.'/openssl.cnf', "[req]\ndistinguished_name=dn\n[dn]\n[ext]\nsubjectAltName=DNS:www.tedem.dev, DNS:tedem.dev\n");

    $options = ['config' => $folder.'/openssl.cnf', 'x509_extensions' => 'ext', 'private_key_type' => OPENSSL_KEYTYPE_EC, 'curve_name' => 'prime256v1'];
    $key = openssl_pkey_new($options);
    openssl_x509_export(openssl_csr_sign(openssl_csr_new(['commonName' => 'tedem.dev'], $key, $options), null, $key, $days, $options), $certificate);
    openssl_pkey_export($key, $private, null, $options);
    File::put($folder.'/server.pem', $certificate.$private);

    $server = proc_open([PHP_BINARY, '-r', <<<'PHP'
        $server = stream_socket_server('ssl://127.0.0.1:0', context: stream_context_create(['ssl' => ['local_cert' => $argv[1]]]));
        echo stream_socket_get_name($server, false), "\n";
        stream_socket_accept($server, 10);
        PHP, $folder.'/server.pem'], [1 => ['pipe', 'w']], $pipes);
    test()->server = $server;

    return mb_trim((string) fgets($pipes[1]));
}

afterEach(function (): void {
    if (isset($this->server)) {
        proc_terminate($this->server);
        proc_close($this->server);
    }

    File::deleteDirectory(storage_path('framework/testing/certificate'));
});

test('the check is quiet while the SSR server answers', function (): void {
    config(['inertia.ssr.enabled' => true, 'app.url' => 'http://localhost']);
    Http::fake(['127.0.0.1:13714/health' => Http::response(['status' => 'OK'])]);

    $this->get('/up/server')->assertOk()->assertSee('OK');
});

test('the check fails when the SSR server is down, but not during a deploy', function (): void {
    config(['inertia.ssr.enabled' => true, 'app.url' => 'http://localhost']);
    // Not the file, which would take the site on this machine down.
    config(['app.maintenance.driver' => 'cache', 'app.maintenance.store' => 'array']);
    Http::fakeSequence('127.0.0.1:13714/health')->pushFailedConnection()->push(['status' => 'OK']);

    $this->artisan('down');
    $this->get('/up/server')->assertOk();
    $this->artisan('up');

    $this->get('/up/server')->assertServiceUnavailable()->assertSee("The SSR server doesn't answer.", false);

    // A bad answer is kept only briefly.
    $this->travel(11)->seconds();
    $this->get('/up/server')->assertOk();
});

test('the check fails when the certificate of the server runs out soon', function (int $days, int $status): void {
    config(['app.url' => 'https://tedem.dev']);
    $this->app->instance(ServerCertificate::class, new ServerCertificate(serveCertificate($days)));

    $this->get('/up/server')->assertStatus($status);
})->with([[60, 200], [9, 503]]);

test('the check fails when the server shows no certificate for the site', function (string $url): void {
    config(['app.url' => $url]);
    $this->app->instance(ServerCertificate::class, new ServerCertificate($url === 'https://tedem.dev' ? '127.0.0.1:1' : serveCertificate(60)));

    $this->get('/up/server')->assertServiceUnavailable()->assertSee("The server's own certificate can't be read.", false);
})->with(['https://tedem.dev', 'https://example.com']);

test('a page that is not rendered on the server is logged once', function (): void {
    Log::spy();

    event(new SsrRenderFailed(['component' => 'site/home'], 'refused', SsrErrorType::Connection));
    event(new SsrRenderFailed(['component' => 'site/ask'], 'refused', SsrErrorType::Connection));
    event(new SsrRenderFailed(['component' => 'site/ask'], 'window is not defined', SsrErrorType::BrowserApi));

    Log::shouldHaveReceived('error')->twice();
});

test('a page waits for the SSR server only briefly', function (): void {
    expect(config('inertia.ssr.timeout'))->toBeGreaterThan(0)->toBeLessThan(10);
});

test('sending an email gives up on a silent server long before nginx gives up on the page', function (): void {
    $transport = Mail::mailer('smtp')->getSymfonyTransport();
    assert($transport instanceof EsmtpTransport);
    $stream = $transport->getStream();
    assert($stream instanceof SocketStream);

    expect($stream->getTimeout())->toBeLessThan(60 / 4);
});
