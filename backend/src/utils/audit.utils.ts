import { Request } from 'express';
import { AuditLog } from '../models/AuditLog';

interface RecordAuditInput {
  req: Request;
  action: string;
  description: string;
  entityType: string;
  entityId?: string;
  madrasaId?: string;
  metadata?: Record<string, unknown>;
}

export const recordAuditLog = async ({
  req,
  action,
  description,
  entityType,
  entityId,
  madrasaId,
  metadata,
}: RecordAuditInput): Promise<void> => {
  try {
    if (!req.user) return;
    await AuditLog.create({
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action,
      description,
      entityType,
      entityId,
      madrasaId: madrasaId || req.user.madrasaId,
      metadata,
    });
  } catch (error) {
    console.error('[AuditLog] Failed to record audit entry:', error);
  }
};
