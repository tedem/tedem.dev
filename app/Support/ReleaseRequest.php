<?php

declare(strict_types=1);

namespace App\Support;

use App\Enums\Locale;
use App\Enums\Project;
use Illuminate\Contracts\Encryption\DecryptException;
use Illuminate\Support\Facades\Crypt;

/**
 * Someone's wish to hear when a project is out, before they confirmed that the address is
 * theirs. It's kept only in the link they get by email, encrypted: Nothing is stored about an
 * address that nobody confirms.
 */
final readonly class ReleaseRequest
{
    /** How long the link works, in days; the email says so. */
    public const int DAYS = 7;

    public function __construct(
        public Project $project,
        public string $email,
        public Locale $locale,
    ) {}

    /** Null for a link that was changed, cut off, or is too old. */
    public static function fromToken(string $token): ?self
    {
        try {
            $data = json_decode(Crypt::decryptString(strtr($token, '-_', '+/')), true);
        } catch (DecryptException) {
            return null;
        }

        // Other texts of the app are encrypted with the same key: Only this one's kind counts.
        if (! is_array($data) || ($data['for'] ?? null) !== self::class || $data['until'] < now()->getTimestamp()) {
            return null;
        }

        return new self(Project::from($data['project']), $data['email'], Locale::from($data['locale']));
    }

    public function token(): string
    {
        $token = Crypt::encryptString(json_encode([
            'for' => self::class,
            'project' => $this->project->value,
            'email' => $this->email,
            'locale' => $this->locale->value,
            'until' => now()->addDays(self::DAYS)->getTimestamp(),
        ], JSON_THROW_ON_ERROR));

        // The characters a path takes as they are.
        return mb_rtrim(strtr($token, '+/', '-_'), '=');
    }
}
