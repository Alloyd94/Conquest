# Persistence and recovery

Alpha.14 keeps the existing localStorage records and schema. Backup & recovery is accessible from the main menu. Download backup saves the active campaign, history and AI speed preference into a versioned JSON envelope with raw records. Restore validates the envelope, the active map and save, and basic archived report structure before writing. Existing history takes precedence for duplicate campaign IDs; incoming unique reports are appended. An incoming active save replaces an existing one only after confirmation; an absent incoming active save never clears it. Cancel makes no changes. Write failure attempts rollback; localStorage is not transactional, so keep external backups. Damaged local history is not automatically erased or repaired. Backups are not the text Chronicles reports, and importing arbitrary corrupted files is not guaranteed to recover them.

No IndexedDB migration in this patch. No network upload, no account, no runtime dependencies. Backups are ordinary local files. Browser tests exercise download and restoring the active campaign. Unit tests cover history merges, cancellation, validation and rollback.

## Alpha.15 — IndexedDB

Migration copies raw legacy records and writes a marker in one transaction. Legacy records are retained unchanged. IndexedDB is authoritative thereafter. Gameplay waits for durable writes; backup restoration commits staged records together. Initialization failure disables campaign entry rather than falling back to stale data. Multi-tab concurrent play is unsupported. Whole-record serialization remains; keep external backups.
