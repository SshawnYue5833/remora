import { journalRepo } from './journal'
import { mediaService } from './media'
import { RECYCLE_RETENTION_DAYS } from './keys'

/** Purges recycle-bin pages past the retention window at app start. */
export function runMaintenance(): void {
  try {
    const purged = journalRepo.purgeExpired(RECYCLE_RETENTION_DAYS)
    purged.forEach((entry) => entry.media.forEach((item) => mediaService.remove(item)))
  } catch (e) {
    console.error('[maintenance]', e)
  }
}
