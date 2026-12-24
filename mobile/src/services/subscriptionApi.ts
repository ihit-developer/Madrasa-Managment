import { api } from '@/services/api';

export interface SubscriptionPlanRecord {
  _id: string;
  name: string;
  code: string;
  monthlyPrice: number;
  yearlyPrice: number;
  currency: string;
  status: 'active' | 'inactive';
}

export interface SubscriptionsDashboard {
  counts: {
    totalPlans: number;
    activeSubscriptions: number;
    trialSubscriptions: number;
    expiredSubscriptions: number;
  };
  plans: SubscriptionPlanRecord[];
}

export const subscriptionApi = {
  getDashboard: () =>
    api.get<{ success: boolean; data: SubscriptionsDashboard }>(
      '/super-admin/subscriptions/dashboard',
    ),
  createPlan: (payload: { name: string; code: string; monthlyPrice: number; yearlyPrice: number }) =>
    api.post<{ success: boolean; message: string }>('/super-admin/subscription-plans', payload),
};
