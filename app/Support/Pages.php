<?php

declare(strict_types=1);

namespace App\Support;

use Illuminate\Contracts\Pagination\LengthAwarePaginator;

/** Where a paginated admin list stands, for the pager under it (components/admin/pager.tsx). */
final class Pages
{
    /**
     * @param  LengthAwarePaginator<int, covariant \Illuminate\Database\Eloquent\Model>  $paginator
     * @return array{page: int, lastPage: int, from: int|null, to: int|null, total: int, previous: string|null, next: string|null}
     */
    public static function of(LengthAwarePaginator $paginator): array
    {
        return [
            'page' => $paginator->currentPage(),
            'lastPage' => $paginator->lastPage(),
            'from' => $paginator->firstItem(),
            'to' => $paginator->lastItem(),
            'total' => $paginator->total(),
            'previous' => $paginator->previousPageUrl(),
            'next' => $paginator->nextPageUrl(),
        ];
    }
}
