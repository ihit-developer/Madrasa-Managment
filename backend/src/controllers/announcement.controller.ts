import { NextFunction, Request, Response } from 'express';
import { AppError } from '../middlewares/errorHandler';
import { Announcement, AnnouncementPriority } from '../models/Announcement';
import { Notification } from '../models/Notification';
import { User } from '../models/User';
import { recordAuditLog } from '../utils/audit.utils';

const getScope = (req: Request): Record<string, unknown> => {
  const scope: Record<string, unknown> = {};
  if (req.user?.madrasaId) scope.madrasaId = req.user.madrasaId;
  else if (req.user?._id) scope.createdBy = req.user._id;
  return scope;
};

export const listAnnouncements = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const announcements = await Announcement.find(getScope(req)).sort({ createdAt: -1 }).limit(100);
    res.status(200).json({ success: true, data: { announcements } });
  } catch (error) {
    next(error);
  }
};

export const createAnnouncement = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const { title, description, priority = 'normal', publishNow = true } = req.body as {
      title: string;
      description: string;
      priority?: AnnouncementPriority;
      publishNow?: boolean;
    };

    if (!title?.trim() || !description?.trim()) {
      throw new AppError('Title and description are required.', 400);
    }

    const announcement = await Announcement.create({
      madrasaId: req.user.madrasaId,
      title: title.trim(),
      description: description.trim(),
      priority,
      targetType: 'all_students',
      status: publishNow ? 'published' : 'draft',
      publishedAt: publishNow ? new Date() : undefined,
      createdBy: req.user._id,
      createdByName: req.user.name,
    });

    if (publishNow) {
      const studentUsers = await User.find({
        role: 'student',
        status: 'active',
        ...(req.user.madrasaId ? { madrasaId: req.user.madrasaId } : {}),
      }).select('_id');

      if (studentUsers.length > 0) {
        await Notification.insertMany(
          studentUsers.map((u) => ({
            madrasaId: req.user?.madrasaId,
            recipientUserId: u._id,
            type: 'announcement',
            title: announcement.title,
            message: announcement.description.slice(0, 200),
            priority: announcement.priority,
            relatedEntityId: announcement._id.toString(),
          })),
        );
      }

      await recordAuditLog({
        req,
        action: 'ANNOUNCEMENT_PUBLISHED',
        description: `Published announcement "${announcement.title}"`,
        entityType: 'announcement',
        entityId: announcement._id.toString(),
      });
    }

    res.status(201).json({
      success: true,
      message: publishNow ? 'Announcement published.' : 'Announcement saved as draft.',
      data: { announcement },
    });
  } catch (error) {
    next(error);
  }
};

export const markNotificationRead = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const updated = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipientUserId: req.user._id },
      { $set: { readAt: new Date() } },
      { new: true },
    );
    if (!updated) throw new AppError('Notification not found.', 404);
    res.status(200).json({ success: true, data: { notification: updated } });
  } catch (error) {
    next(error);
  }
};

export const markAllNotificationsRead = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    await Notification.updateMany(
      { recipientUserId: req.user._id, readAt: { $exists: false } },
      { $set: { readAt: new Date() } },
    );
    res.status(200).json({ success: true, message: 'All notifications marked as read.' });
  } catch (error) {
    next(error);
  }
};
