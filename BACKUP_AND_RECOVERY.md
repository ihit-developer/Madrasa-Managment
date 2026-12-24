# Backup & Recovery Plan — Madrasa Management System

## Recommended MongoDB Atlas Backup Strategy
- **Continuous Cloud Backup** or **Daily Automated Snapshots** enabled in MongoDB Atlas.
- **Retention:** 7 daily snapshots, 4 weekly snapshots, 12 monthly snapshots.
- **Targets:** RTO ≤ 2 hours, RPO ≤ 24 hours (or ≤ 5 minutes with continuous backup).

## Manual Export / Verification
```bash
mongodump --uri="$MONGODB_URI" --out=./backup-$(date +%Y%m%d)
mongorestore --uri="$TEST_MONGODB_URI" ./backup-YYYYMMDD
```

Always test restores against a **non-production** database before relying on a backup. Never commit dumps or credentials to Git.
