import { NextFunction, Request, Response } from 'express';
import { AppError } from '../middlewares/errorHandler';
import { MadrasaSettings } from '../models/MadrasaSettings';
import { recordAuditLog } from '../utils/audit.utils';

const getOwnerKey = (req: Request): string => {
  return req.user?.madrasaId ? `madrasa:${req.user.madrasaId.toString()}` : 'default';
};

export const getMadrasaSettings = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const ownerKey = getOwnerKey(req);
    let settings = await MadrasaSettings.findOne({ ownerKey });
    if (!settings) {
      settings = await MadrasaSettings.create({
        ownerKey,
        madrasaId: req.user?.madrasaId,
      });
    }
    res.status(200).json({ success: true, data: { settings } });
  } catch (error) {
    next(error);
  }
};

export const updateMadrasaSettings = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const ownerKey = getOwnerKey(req);
    let settings = await MadrasaSettings.findOne({ ownerKey });
    if (!settings) {
      settings = new MadrasaSettings({ ownerKey, madrasaId: req.user.madrasaId });
    }

    const { profile, feeSettings, regionalSettings, branding } = req.body;

    if (profile) {
      if (profile.name !== undefined) settings.profile.name = String(profile.name).trim();
      if (profile.city !== undefined) settings.profile.city = String(profile.city).trim();
      if (profile.address !== undefined) settings.profile.address = String(profile.address).trim();
      if (profile.contactNumber !== undefined) {
        settings.profile.contactNumber = String(profile.contactNumber).trim();
      }
      if (profile.principalName !== undefined) {
        settings.profile.principalName = String(profile.principalName).trim();
      }
    }

    if (feeSettings) {
      if (feeSettings.defaultDueDay !== undefined) {
        const day = Number(feeSettings.defaultDueDay);
        if (day < 1 || day > 28) throw new AppError('Due day must be between 1 and 28.', 400);
        settings.feeSettings.defaultDueDay = day;
      }
      if (feeSettings.lateFeeAmount !== undefined) {
        const amt = Number(feeSettings.lateFeeAmount);
        if (amt < 0) throw new AppError('Late fee cannot be negative.', 400);
        settings.feeSettings.lateFeeAmount = amt;
      }
      if (typeof feeSettings.lateFeeEnabled === 'boolean') {
        settings.feeSettings.lateFeeEnabled = feeSettings.lateFeeEnabled;
      }
    }

    if (regionalSettings) {
      if (regionalSettings.language === 'en' || regionalSettings.language === 'ur') {
        settings.regionalSettings.language = regionalSettings.language;
      }
      if (regionalSettings.timezone) {
        settings.regionalSettings.timezone = String(regionalSettings.timezone).trim();
      }
    }

    if (branding?.receiptFooter !== undefined) {
      settings.branding.receiptFooter = String(branding.receiptFooter).trim();
    }

    settings.updatedBy = req.user._id;
    await settings.save();

    await recordAuditLog({
      req,
      action: 'SETTINGS_UPDATED',
      description: `Updated Madrasa settings (${settings.profile.name})`,
      entityType: 'madrasa_settings',
      entityId: settings._id.toString(),
    });

    res.status(200).json({
      success: true,
      message: 'Madrasa settings saved.',
      data: { settings },
    });
  } catch (error) {
    next(error);
  }
};
