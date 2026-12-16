<?php

declare(strict_types=1);

namespace App\Observers;

use App\Models\TimeEntry;
use App\Service\Retainer\CapEnforcer;

class TimeEntryRetainerObserver
{
    public function __construct(
        private readonly CapEnforcer $enforcer,
    ) {}

    public function saving(TimeEntry $entry): void
    {
        $this->enforcer->enforceForEntry($entry);
    }
}
