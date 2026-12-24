import { NextFunction, Request, Response } from 'express';
import { AppError } from '../middlewares/errorHandler';
import { MadrasaSubscription, SubscriptionPlan } from '../models/Subscription';
import { recordAuditLog } from '../utils/audit.utils';

export const getSubscriptionsDashboard = async (
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const [plans, subscriptions] = await Promise.all([
      SubscriptionPlan.find().sort({ monthlyPrice: 1 }),
      MadrasaSubscription.find().sort({ createdAt: -1 }),
    ]);

    const counts = {
      totalPlans: plans.length,
      activeSubscriptions: subscriptions.filter((s) => s.status === 'active').length,
      trialSubscriptions: subscriptions.filter((s) => s.status === 'trial').length,
      expiredSubscriptions: subscriptions.filter((s) => s.status === 'expired').length,
    };

    res.status(200).json({
      success: true,
      data: { counts, plans, subscriptions },
    });
  } catch (error) {
    next(error);
  }
};

export const createSubscriptionPlan = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const { name, code, description, monthlyPrice, yearlyPrice, maxTeachers, maxStudents, features } = req.body;

    if (!name || !code) throw new AppError('Plan name and code are required.', 400);
    const mPrice = Number(monthlyPrice);
    const yPrice = Number(yearlyPrice);
    if (Number.isNaN(mPrice) || mPrice < 0 || Number.isNaN(yPrice) || yPrice < 0) {
      throw new AppError('Plan prices must be non-negative numbers.', 400);
    }

    const plan = await SubscriptionPlan.create({
      name: String(name).trim(),
      code: String(code).trim().toUpperCase(),
      description: description?.trim() || undefined,
      monthlyPrice: mPrice,
      yearlyPrice: yPrice,
      currency: 'PKR',
      maxTeachers: maxTeachers ? Number(maxTeachers) : undefined,
      maxStudents: maxStudents ? Number(maxStudents) : undefined,
      features: Array.isArray(features) ? features : [],
      status: 'active',
      createdBy: req.user._id,
    });

    await recordAuditLog({
      req,
      action: 'SUBSCRIPTION_PLAN_CREATED',
      description: `Created SaaS plan "${plan.name}" (${plan.code}) — Rs. ${plan.monthlyPrice}/mo`,
      entityType: 'subscription_plan',
      entityId: plan._id.toString(),
    });

    res.status(201).json({ success: true, message: 'Subscription plan created.', data: { plan } });
  } catch (error) {
    next(error);
  }
};

export const getTeacherSubscription = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const filter: Record<string, unknown> = {};
    if (req.user?.madrasaId) filter.madrasaId = req.user.madrasaId;
    const [subscription, plans] = await Promise.all([
      MadrasaSubscription.findOne(filter).sort({ createdAt: -1 }),
      SubscriptionPlan.find({ status: 'active' }).sort({ monthlyPrice: 1 }),
    ]);

    res.status(200).json({
      success: true,
      data: { subscription, availablePlans: plans },
    });
  } catch (error) {
    next(error);
  }
};
