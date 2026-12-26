import { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Download, FileText, Search, Share2, X } from 'lucide-react-native';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { CustomHeader } from '@/components/navigation/CustomHeader';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { StatusBadge } from '@/components/common/StatusBadge';
import { CalendarDatePicker } from '@/components/forms/CalendarDatePicker';
import { CustomInput } from '@/components/forms/CustomInput';
import { CustomButton } from '@/components/forms/CustomButton';
import { feeApi, FeeInvoiceRecord } from '@/services/feeApi';
import { paymentApi, PaymentMethod } from '@/services/paymentApi';
import { ApiError } from '@/services/api';
import { colors } from '@/constants/colors';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { shadows } from '@/theme';

type FilterStatus = 'all' | 'paid' | 'partial' | 'unpaid' | 'overdue';
type FilterCategory = 'all' | 'hifz' | 'nazra' | 'qaida' | 'other';

const CATEGORY_FILTERS: Array<{ key: FilterCategory; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'hifz', label: 'Hifz' },
  { key: 'nazra', label: 'Nazra' },
  { key: 'qaida', label: 'Qaida' },
  { key: 'other', label: 'Other' },
];

const getInvoiceCategory = (inv: FeeInvoiceRecord): Exclude<FilterCategory, 'all'> => {
  const raw = inv.itemsSnapshot?.[0]?.categoryName?.toLowerCase() ?? '';
  if (raw.includes('hifz')) return 'hifz';
  if (raw.includes('nazra')) return 'nazra';
  if (raw.includes('qaida')) return 'qaida';
  return 'other';
};

const PAYMENT_METHODS: Array<{ key: PaymentMethod; label: string }> = [
  { key: 'cash', label: 'Cash' },
  { key: 'bank_transfer', label: 'Bank' },
  { key: 'jazzcash', label: 'JazzCash' },
  { key: 'easypaisa', label: 'Easypaisa' },
  { key: 'other', label: 'Other' },
];

const STATUS_FILTERS: Array<{ key: FilterStatus; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'paid', label: 'Paid' },
  { key: 'partial', label: 'Partial' },
  { key: 'unpaid', label: 'Unpaid' },
  { key: 'overdue', label: 'Overdue' },
];

const getDisplayStatus = (inv: FeeInvoiceRecord): Exclude<FilterStatus, 'all'> => {
  if (inv.status === 'paid' || inv.balanceAmount <= 0) return 'paid';
  if (inv.status === 'partial') return 'partial';
  if (inv.dueDate && new Date(inv.dueDate).getTime() < Date.now()) return 'overdue';
  return 'unpaid';
};

const badgeVariantFor = (status: Exclude<FilterStatus, 'all'>) => {
  if (status === 'paid') return 'success';
  if (status === 'partial') return 'warning';
  return 'error';
};

export default function TeacherPaymentsScreen() {
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<FilterCategory>('all');
  const [periodFilter, setPeriodFilter] = useState('');
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().slice(0, 10));

  // Collect Fee Modal state
  const [activeInvoice, setActiveInvoice] = useState<FeeInvoiceRecord | null>(null);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [reference, setReference] = useState('');
  const [remarks, setRemarks] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);
  const [receiptData, setReceiptData] = useState<{
    invoice: FeeInvoiceRecord;
    receiptNumber: string;
    amount: number;
    date: string;
    method: string;
    receivedByName: string;
  } | null>(null);

  const invoicesQuery = useQuery({
    queryKey: ['teacher', 'fees', 'invoices'],
    queryFn: feeApi.listInvoices,
  });

  const paymentsQuery = useQuery({
    queryKey: ['teacher', 'payments'],
    queryFn: paymentApi.list,
  });

  const latestPaymentByInvoice = useMemo(() => {
    const map = new Map<
      string,
      {
        id: string;
        amount: number;
        date: string;
        method: string;
        receiptNumber: string;
        receivedByName: string;
      }
    >();
    for (const p of paymentsQuery.data?.data.payments ?? []) {
      if (p.status !== 'completed') continue;
      if (!map.has(p.invoiceId)) {
        map.set(p.invoiceId, {
          id: p._id,
          amount: p.amount,
          date: p.paymentDate,
          method: p.paymentMethod,
          receiptNumber: p.receiptNumber,
          receivedByName: p.receivedByName,
        });
      }
    }
    return map;
  }, [paymentsQuery.data]);

  const handleDownloadFile = async () => {
    if (!receiptData) return;
    const formattedDate = new Date(receiptData.date).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const category = getInvoiceCategory(receiptData.invoice).toUpperCase();

    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const html = `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Fee Receipt - ${receiptData.receiptNumber}</title>
    <style>
      body { font-family: Arial, sans-serif; padding: 32px; color: #17231B; }
      .box { border: 2px solid #166534; border-radius: 12px; padding: 24px; max-width: 520px; margin: 0 auto; }
      .header { background: #14532D; color: #fff; padding: 16px; border-radius: 8px; text-align: center; margin-bottom: 20px; }
      .header h1 { margin: 0; font-size: 20px; }
      .header p { margin: 4px 0 0; color: #DCFCE7; font-size: 12px; }
      .row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #E5E7EB; font-size: 14px; }
      .label { color: #6B7280; }
      .val { font-weight: bold; }
      .total { background: #DCFCE7; padding: 12px; border-radius: 8px; margin-top: 16px; display: flex; justify-content: space-between; font-size: 16px; font-weight: bold; color: #14532D; }
      .footer { text-align: center; margin-top: 24px; font-size: 12px; color: #6B7280; }
    </style>
  </head>
  <body>
    <div class="box">
      <div class="header">
        <h1>Madrasa Management</h1>
        <p>Official Tuition Fee Receipt</p>
      </div>
      <div class="row"><span class="label">Receipt #</span><span class="val">${receiptData.receiptNumber}</span></div>
      <div class="row"><span class="label">Student Name</span><span class="val">${receiptData.invoice.studentName}</span></div>
      <div class="row"><span class="label">Admission #</span><span class="val">${receiptData.invoice.admissionNumber}</span></div>
      <div class="row"><span class="label">Category</span><span class="val">${category}</span></div>
      <div class="row"><span class="label">Billing Month</span><span class="val">${receiptData.invoice.billingPeriod}</span></div>
      <div class="row"><span class="label">Invoice #</span><span class="val">${receiptData.invoice.invoiceNumber}</span></div>
      <div class="row"><span class="label">Payment Date</span><span class="val">${formattedDate}</span></div>
      <div class="row"><span class="label">Payment Method</span><span class="val">${receiptData.method.toUpperCase()}</span></div>
      <div class="row"><span class="label">Remaining Balance</span><span class="val">Rs. ${receiptData.invoice.balanceAmount}</span></div>
      <div class="row"><span class="label">Received By</span><span class="val">${receiptData.receivedByName}</span></div>
      <div class="total"><span>Amount Paid</span><span>Rs. ${receiptData.amount}</span></div>
      <div class="footer">JazakAllah Khair for your timely payment.</div>
    </div>
  </body>
</html>`;
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `fee-receipt-${receiptData.receiptNumber}.html`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      return;
    }

    await handleDownloadOrShareReceipt();
  };

  const handleDownloadOrShareReceipt = async () => {
    if (!receiptData) return;
    const formattedDate = new Date(receiptData.date).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const category = getInvoiceCategory(receiptData.invoice).toUpperCase();

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const win = window.open('', '_blank', 'width=600,height=750');
      if (win) {
        win.document.write(`
          <html>
            <head>
              <title>Fee Receipt - ${receiptData.receiptNumber}</title>
              <style>
                body { font-family: Arial, sans-serif; padding: 32px; color: #17231B; }
                .box { border: 2px solid #166534; border-radius: 12px; padding: 24px; max-width: 520px; margin: 0 auto; }
                .header { background: #14532D; color: #fff; padding: 16px; border-radius: 8px; text-align: center; margin-bottom: 20px; }
                .header h1 { margin: 0; font-size: 20px; }
                .header p { margin: 4px 0 0; color: #DCFCE7; font-size: 12px; }
                .row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #E5E7EB; font-size: 14px; }
                .label { color: #6B7280; }
                .val { font-weight: bold; }
                .total { background: #DCFCE7; padding: 12px; border-radius: 8px; margin-top: 16px; display: flex; justify-content: space-between; font-size: 16px; font-weight: bold; color: #14532D; }
                .footer { text-align: center; margin-top: 24px; font-size: 12px; color: #6B7280; }
              </style>
            </head>
            <body>
              <div class="box">
                <div class="header">
                  <h1>Madrasa Management</h1>
                  <p>Official Tuition Fee Receipt</p>
                </div>
                <div class="row"><span class="label">Receipt #</span><span class="val">${receiptData.receiptNumber}</span></div>
                <div class="row"><span class="label">Student Name</span><span class="val">${receiptData.invoice.studentName}</span></div>
                <div class="row"><span class="label">Admission #</span><span class="val">${receiptData.invoice.admissionNumber}</span></div>
                <div class="row"><span class="label">Category</span><span class="val">${category}</span></div>
                <div class="row"><span class="label">Billing Month</span><span class="val">${receiptData.invoice.billingPeriod}</span></div>
                <div class="row"><span class="label">Invoice #</span><span class="val">${receiptData.invoice.invoiceNumber}</span></div>
                <div class="row"><span class="label">Payment Date</span><span class="val">${formattedDate}</span></div>
                <div class="row"><span class="label">Payment Method</span><span class="val">${receiptData.method.toUpperCase()}</span></div>
                <div class="row"><span class="label">Remaining Balance</span><span class="val">Rs. ${receiptData.invoice.balanceAmount}</span></div>
                <div class="row"><span class="label">Received By</span><span class="val">${receiptData.receivedByName}</span></div>
                <div class="total"><span>Amount Paid</span><span>Rs. ${receiptData.amount}</span></div>
                <div class="footer">JazakAllah Khair for your timely payment.</div>
              </div>
              <script>window.print();</script>
            </body>
          </html>
        `);
        win.document.close();
      }
      return;
    }

    const text = [
      'MADRASA MANAGEMENT — FEE RECEIPT',
      `Receipt #: ${receiptData.receiptNumber}`,
      `Student: ${receiptData.invoice.studentName} (${receiptData.invoice.admissionNumber})`,
      `Category: ${category}`,
      `Month: ${receiptData.invoice.billingPeriod}`,
      `Amount Paid: Rs. ${receiptData.amount}`,
      `Remaining Balance: Rs. ${receiptData.invoice.balanceAmount}`,
      `Method: ${receiptData.method.toUpperCase()}`,
      `Date: ${formattedDate}`,
      `Received By: ${receiptData.receivedByName}`,
    ].join('\n');
    await Share.share({ message: text });
  };

  const [reverseTarget, setReverseTarget] = useState<{
    studentName: string;
    paymentId: string;
    amountPaid: number;
  } | null>(null);
  const [reverseReason, setReverseReason] = useState('Collected from wrong student');

  const reverseMutation = useMutation({
    mutationFn: ({ paymentId, reason }: { paymentId: string; reason: string }) =>
      paymentApi.reverse(paymentId, reason),
    onSuccess: (res) => {
      setSuccessBanner(res.message);
      setModalError(null);
      setReverseTarget(null);
      void queryClient.invalidateQueries({ queryKey: ['teacher', 'fees', 'invoices'] });
      void queryClient.invalidateQueries({ queryKey: ['teacher', 'payments'] });
      void queryClient.invalidateQueries({ queryKey: ['teacher', 'fee-reminders', 'dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['teacher', 'reports', 'overview'] });
    },
    onError: (err) => {
      setSuccessBanner(null);
      setModalError((err as ApiError).message || 'Failed to reverse payment.');
    },
  });

  const confirmReverse = (studentName: string, paymentId: string, amountPaid: number) => {
    setModalError(null);
    setReverseReason('Collected from wrong student');
    setReverseTarget({ studentName, paymentId, amountPaid });
  };

  const recordMutation = useMutation({
    mutationFn: paymentApi.record,
    onSuccess: (res) => {
      setSuccessBanner(res.message || 'Payment recorded successfully.');
      setModalError(null);
      setActiveInvoice(null);
      setAmount('');
      setReference('');
      setRemarks('');
      setMethod('cash');
      void queryClient.invalidateQueries({ queryKey: ['teacher', 'fees', 'invoices'] });
      void queryClient.invalidateQueries({ queryKey: ['teacher', 'payments'] });
      void queryClient.invalidateQueries({ queryKey: ['teacher', 'fee-reminders', 'dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['teacher', 'reports', 'overview'] });
    },
    onError: (err) => {
      setModalError((err as ApiError).message || 'Failed to record payment.');
    },
  });

  const activeInvoices = useMemo(
    () => (invoicesQuery.data?.data.invoices ?? []).filter((i) => i.status !== 'cancelled'),
    [invoicesQuery.data],
  );

  const filteredInvoices = useMemo(() => {
    const q = search.trim().toLowerCase();
    const p = periodFilter.trim();

    return activeInvoices.filter((inv) => {
      const displayStatus = getDisplayStatus(inv);
      const invCategory = getInvoiceCategory(inv);
      const matchStatus = statusFilter === 'all' || displayStatus === statusFilter;
      const matchCategory = categoryFilter === 'all' || invCategory === categoryFilter;
      const matchPeriod = !p || inv.billingPeriod.includes(p);
      const matchSearch =
        !q ||
        inv.studentName.toLowerCase().includes(q) ||
        inv.admissionNumber.toLowerCase().includes(q) ||
        inv.invoiceNumber.toLowerCase().includes(q);
      return matchStatus && matchCategory && matchPeriod && matchSearch;
    });
  }, [activeInvoices, search, statusFilter, categoryFilter, periodFilter]);

  const summary = useMemo(() => {
    let paidCount = 0;
    let partialCount = 0;
    let unpaidCount = 0;
    let totalCollected = 0;
    let totalOutstanding = 0;

    for (const inv of filteredInvoices) {
      const s = getDisplayStatus(inv);
      if (s === 'paid') paidCount += 1;
      else if (s === 'partial') partialCount += 1;
      else unpaidCount += 1;

      totalCollected += inv.paidAmount || 0;
      totalOutstanding += inv.balanceAmount || 0;
    }

    return {
      totalStudents: filteredInvoices.length,
      paidCount,
      partialCount,
      unpaidCount,
      totalCollected,
      totalOutstanding,
    };
  }, [filteredInvoices]);

  const openCollectModal = (inv: FeeInvoiceRecord) => {
    setModalError(null);
    setSuccessBanner(null);
    setActiveInvoice(inv);
    setAmount(String(inv.balanceAmount));
    setMethod('cash');
    setReference('');
    setRemarks('');
  };

  const handleConfirmCollection = () => {
    if (!activeInvoice) return;
    setModalError(null);
    const num = Number(amount);
    if (Number.isNaN(num) || num <= 0) {
      setModalError('Enter a valid amount greater than zero.');
      return;
    }
    if (num > activeInvoice.balanceAmount) {
      setModalError(`Amount cannot exceed remaining balance (Rs. ${activeInvoice.balanceAmount}).`);
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(paymentDate.trim())) {
      setModalError('Payment date must be in YYYY-MM-DD format.');
      return;
    }

    recordMutation.mutate({
      invoiceId: activeInvoice._id,
      amount: num,
      paymentMethod: method,
      paymentDate: paymentDate.trim(),
      transactionReference: reference.trim() || undefined,
      remarks: remarks.trim() || undefined,
    });
  };

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setCategoryFilter('all');
    setPeriodFilter('');
  };

  const hasFilters = Boolean(search || statusFilter !== 'all' || categoryFilter !== 'all' || periodFilter);

  return (
    <ScreenContainer padded={false}>
      <CustomHeader
        title="Tuition Fee Collection"
        subtitle={`${summary.totalStudents} student invoice(s)`}
        showBack
        onBackPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      />

      {/* Summary Cards */}
      <View style={styles.summaryGrid}>
        <View style={styles.sumCard}>
          <Text style={styles.sumLabel}>Students</Text>
          <Text style={styles.sumValue}>{summary.totalStudents}</Text>
        </View>
        <View style={styles.sumCard}>
          <Text style={styles.sumLabel}>Paid</Text>
          <Text style={[styles.sumValue, { color: colors.success }]}>{summary.paidCount}</Text>
        </View>
        <View style={styles.sumCard}>
          <Text style={styles.sumLabel}>Partial</Text>
          <Text style={[styles.sumValue, { color: colors.warning }]}>{summary.partialCount}</Text>
        </View>
        <View style={styles.sumCard}>
          <Text style={styles.sumLabel}>Unpaid</Text>
          <Text style={[styles.sumValue, { color: colors.error }]}>{summary.unpaidCount}</Text>
        </View>
      </View>

      <View style={styles.totalsRow}>
        <View style={styles.totalBox}>
          <Text style={styles.totalLabel}>Total Collected</Text>
          <Text style={[styles.totalValue, { color: colors.success }]}>
            Rs. {summary.totalCollected}
          </Text>
        </View>
        <View style={styles.totalBox}>
          <Text style={styles.totalLabel}>Total Outstanding</Text>
          <Text style={[styles.totalValue, { color: colors.error }]}>
            Rs. {summary.totalOutstanding}
          </Text>
        </View>
      </View>

      {successBanner ? (
        <View style={styles.successBanner}>
          <CheckCircle2 size={16} color={colors.success} />
          <Text style={styles.successText}>{successBanner}</Text>
        </View>
      ) : null}

      {/* Search & Filters */}
      <View style={styles.filterSection}>
        <View style={styles.searchRow}>
          <View style={styles.searchInputWrap}>
            <CustomInput
              placeholder="Search student or admission #..."
              value={search}
              onChangeText={setSearch}
              style={{ marginBottom: 0, paddingLeft: 36 }}
            />
            <Search size={16} color={colors.textSecondary} style={styles.searchIcon} />
          </View>
          <View style={styles.dateFilter}>
            <CalendarDatePicker
              value={paymentDate}
              onChange={setPaymentDate}
            />
          </View>
        </View>

        <View style={styles.chipRow}>
          {CATEGORY_FILTERS.map((c) => (
            <TouchableOpacity
              key={c.key}
              onPress={() => setCategoryFilter(c.key)}
              style={[styles.chip, categoryFilter === c.key && styles.chipActive]}
            >
              <Text style={[styles.chipText, categoryFilter === c.key && styles.chipTextActive]}>
                {c.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.chipRow}>
          {STATUS_FILTERS.map((f) => (
            <TouchableOpacity
              key={f.key}
              onPress={() => setStatusFilter(f.key)}
              style={[styles.chip, statusFilter === f.key && styles.chipActive]}
            >
              <Text style={[styles.chipText, statusFilter === f.key && styles.chipTextActive]}>
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
          {hasFilters ? (
            <TouchableOpacity onPress={clearFilters} style={styles.clearBtn}>
              <Text style={styles.clearText}>Clear</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Student-Wise List */}
      {invoicesQuery.isLoading ? (
        <LoadingIndicator message="Loading student tuition fees..." />
      ) : invoicesQuery.error ? (
        <View style={styles.pad}>
          <ErrorMessage message="Failed to load tuition fee records." />
        </View>
      ) : (
        <FlatList
          data={filteredInvoices}
          keyExtractor={(item) => item._id}
          refreshing={invoicesQuery.isRefetching || paymentsQuery.isRefetching}
          onRefresh={() => {
            void invoicesQuery.refetch();
            void paymentsQuery.refetch();
          }}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <EmptyState
              title="No matching tuition invoices"
              description="Generate monthly tuition invoices in Tuition Fee Setup to collect fees here."
            />
          }
          renderItem={({ item }) => {
            const status = getDisplayStatus(item);
            const isPaid = status === 'paid';
            const lastPayment = latestPaymentByInvoice.get(item._id);

            return (
              <View style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.studentName}>{item.studentName}</Text>
                    <Text style={styles.studentMeta}>
                      {item.admissionNumber} • {getInvoiceCategory(item).toUpperCase()} • {item.billingPeriod}
                    </Text>
                  </View>
                  <StatusBadge
                    label={status.charAt(0).toUpperCase() + status.slice(1)}
                    variant={badgeVariantFor(status)}
                  />
                </View>

                <View style={styles.amountsRow}>
                  <View style={styles.amountCol}>
                    <Text style={styles.amountLabel}>Tuition Fee</Text>
                    <Text style={styles.amountVal}>Rs. {item.totalAmount}</Text>
                  </View>
                  <View style={styles.amountCol}>
                    <Text style={styles.amountLabel}>Paid</Text>
                    <Text style={[styles.amountVal, { color: colors.success }]}>
                      Rs. {item.paidAmount}
                    </Text>
                  </View>
                  <View style={styles.amountCol}>
                    <Text style={styles.amountLabel}>Balance</Text>
                    <Text
                      style={[
                        styles.amountVal,
                        { color: isPaid ? colors.textSecondary : colors.error },
                      ]}
                    >
                      Rs. {item.balanceAmount}
                    </Text>
                  </View>
                </View>

                <View style={styles.cardFooter}>
                  <View style={styles.footerInfoRow}>
                    <Text style={styles.invoiceNo} numberOfLines={1}>
                      {item.invoiceNumber}
                    </Text>
                    {lastPayment ? (
                      <Text style={styles.paidDateText} numberOfLines={1}>
                        Paid on:{' '}
                        {new Date(lastPayment.date).toLocaleDateString('en-GB', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </Text>
                    ) : null}
                  </View>

                  <View style={styles.footerActions}>
                    {lastPayment ? (
                      <>
                        <TouchableOpacity
                          style={styles.receiptBtn}
                          onPress={() =>
                            setReceiptData({
                              invoice: item,
                              receiptNumber: lastPayment.receiptNumber,
                              amount: lastPayment.amount,
                              date: lastPayment.date,
                              method: lastPayment.method,
                              receivedByName: lastPayment.receivedByName,
                            })
                          }
                        >
                          <FileText size={14} color={colors.primaryDark} />
                          <Text style={styles.receiptBtnText}>Receipt</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.undoBtn}
                          disabled={reverseMutation.isPending}
                          onPress={() =>
                            confirmReverse(item.studentName, lastPayment.id, lastPayment.amount)
                          }
                        >
                          <Text style={styles.undoBtnText}>Undo</Text>
                        </TouchableOpacity>
                      </>
                    ) : null}
                    {isPaid ? (
                      <View style={styles.completedPill}>
                        <Text style={styles.completedPillText}>Completed</Text>
                      </View>
                    ) : (
                      <TouchableOpacity
                        style={styles.collectActionBtn}
                        onPress={() => openCollectModal(item)}
                      >
                        <Text style={styles.collectActionText}>Collect Fee</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              </View>
            );
          }}
        />
      )}

      {/* Collect Fee Modal */}
      <Modal
        visible={Boolean(activeInvoice)}
        transparent
        animationType="fade"
        onRequestClose={() => setActiveInvoice(null)}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={() => setActiveInvoice(null)} />
          {activeInvoice ? (
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalTitle}>Collect Tuition Fee</Text>
                  <Text style={styles.modalSub}>
                    {activeInvoice.studentName} • {getInvoiceCategory(activeInvoice).toUpperCase()} • {activeInvoice.admissionNumber}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setActiveInvoice(null)} hitSlop={8}>
                  <X size={20} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>

              <View style={styles.modalSummary}>
                <View style={styles.modalSumItem}>
                  <Text style={styles.amountLabel}>Total Fee</Text>
                  <Text style={styles.amountVal}>Rs. {activeInvoice.totalAmount}</Text>
                </View>
                <View style={styles.modalSumItem}>
                  <Text style={styles.amountLabel}>Paid</Text>
                  <Text style={[styles.amountVal, { color: colors.success }]}>
                    Rs. {activeInvoice.paidAmount}
                  </Text>
                </View>
                <View style={styles.modalSumItem}>
                  <Text style={styles.amountLabel}>Remaining</Text>
                  <Text style={[styles.amountVal, { color: colors.error }]}>
                    Rs. {activeInvoice.balanceAmount}
                  </Text>
                </View>
              </View>

              {modalError ? (
                <View style={{ marginBottom: spacing.sm }}>
                  <ErrorMessage message={modalError} />
                </View>
              ) : null}

              <CustomInput
                label="Amount to Collect (PKR) *"
                keyboardType="numeric"
                value={amount}
                onChangeText={setAmount}
              />

              <Text style={styles.methodLabel}>Payment Method</Text>
              <View style={styles.chipRow}>
                {PAYMENT_METHODS.map((m) => (
                  <TouchableOpacity
                    key={m.key}
                    onPress={() => setMethod(m.key)}
                    style={[styles.chip, method === m.key && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, method === m.key && styles.chipTextActive]}>
                      {m.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <CustomInput
                label="Transaction Reference (optional)"
                placeholder="Bank / JazzCash / Easypaisa ref"
                value={reference}
                onChangeText={setReference}
              />
              <CustomInput
                label="Remarks (optional)"
                placeholder="Optional note"
                value={remarks}
                onChangeText={setRemarks}
              />

              <View style={styles.modalActions}>
                <CustomButton
                  title="Cancel"
                  variant="outline"
                  fullWidth={false}
                  style={{ flex: 1 }}
                  onPress={() => setActiveInvoice(null)}
                />
                <CustomButton
                  title="Confirm Collection"
                  fullWidth={false}
                  loading={recordMutation.isPending}
                  style={{ flex: 1.5 }}
                  onPress={handleConfirmCollection}
                />
              </View>
            </View>
          ) : null}
        </View>
      </Modal>

      {/* Fee Receipt Modal */}
      <Modal
        visible={Boolean(receiptData)}
        transparent
        animationType="fade"
        onRequestClose={() => setReceiptData(null)}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={() => setReceiptData(null)} />
          {receiptData ? (
            <View style={styles.modalCard}>
              <View style={styles.receiptHeader}>
                <Text style={styles.receiptBrand}>Madrasa Management</Text>
                <Text style={styles.receiptSub}>Official Tuition Fee Receipt</Text>
              </View>

              <View style={styles.receiptRows}>
                <View style={styles.receiptRow}>
                  <Text style={styles.amountLabel}>Receipt #</Text>
                  <Text style={styles.amountVal}>{receiptData.receiptNumber}</Text>
                </View>
                <View style={styles.receiptRow}>
                  <Text style={styles.amountLabel}>Student</Text>
                  <Text style={styles.amountVal}>{receiptData.invoice.studentName}</Text>
                </View>
                <View style={styles.receiptRow}>
                  <Text style={styles.amountLabel}>Admission #</Text>
                  <Text style={styles.amountVal}>{receiptData.invoice.admissionNumber}</Text>
                </View>
                <View style={styles.receiptRow}>
                  <Text style={styles.amountLabel}>Category</Text>
                  <Text style={styles.amountVal}>
                    {getInvoiceCategory(receiptData.invoice).toUpperCase()}
                  </Text>
                </View>
                <View style={styles.receiptRow}>
                  <Text style={styles.amountLabel}>Billing Month</Text>
                  <Text style={styles.amountVal}>{receiptData.invoice.billingPeriod}</Text>
                </View>
                <View style={styles.receiptRow}>
                  <Text style={styles.amountLabel}>Payment Date</Text>
                  <Text style={styles.amountVal}>
                    {new Date(receiptData.date).toLocaleDateString('en-GB', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </Text>
                </View>
                <View style={styles.receiptRow}>
                  <Text style={styles.amountLabel}>Method</Text>
                  <Text style={styles.amountVal}>{receiptData.method.toUpperCase()}</Text>
                </View>
                <View style={styles.receiptRow}>
                  <Text style={styles.amountLabel}>Remaining Balance</Text>
                  <Text style={styles.amountVal}>Rs. {receiptData.invoice.balanceAmount}</Text>
                </View>
                <View style={styles.receiptRow}>
                  <Text style={styles.amountLabel}>Received By</Text>
                  <Text style={styles.amountVal}>{receiptData.receivedByName}</Text>
                </View>
              </View>

              <View style={styles.receiptTotalBox}>
                <Text style={styles.receiptTotalLabel}>Amount Paid</Text>
                <Text style={styles.receiptTotalVal}>Rs. {receiptData.amount}</Text>
              </View>

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.downloadBtn}
                  onPress={() => void handleDownloadFile()}
                >
                  <Download size={16} color={colors.primaryDark} />
                  <Text style={styles.downloadBtnText}>Download</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.shareBtn}
                  onPress={() => void handleDownloadOrShareReceipt()}
                >
                  <Share2 size={16} color={colors.textInverse} />
                  <Text style={styles.shareBtnText}>
                    {Platform.OS === 'web' ? 'Print / PDF' : 'Share'}
                  </Text>
                </TouchableOpacity>
              </View>
              <View style={{ marginTop: spacing.sm }}>
                <CustomButton
                  title="Close"
                  variant="outline"
                  onPress={() => setReceiptData(null)}
                />
              </View>
            </View>
          ) : null}
        </View>
      </Modal>

      <Modal
        visible={!!reverseTarget}
        transparent
        animationType="slide"
        onRequestClose={() => setReverseTarget(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { maxWidth: 440, alignSelf: 'center', width: '100%' }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Undo / Reverse Payment</Text>
              <TouchableOpacity onPress={() => setReverseTarget(null)}>
                <X size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
            {reverseTarget ? (
              <View style={{ gap: spacing.sm }}>
                <Text style={{ ...typography.bodySmall, color: colors.textSecondary }}>
                  Reversing Rs. {reverseTarget.amountPaid.toLocaleString()} for{' '}
                  <Text style={{ fontWeight: '700', color: colors.textPrimary }}>
                    {reverseTarget.studentName}
                  </Text>
                  . The student will be notified with this reason.
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
                  {[
                    'Collected from wrong student',
                    'Wrong amount entered',
                    'Duplicate entry',
                  ].map((preset) => (
                    <TouchableOpacity
                      key={preset}
                      onPress={() => setReverseReason(preset)}
                      style={{
                        paddingHorizontal: spacing.sm,
                        paddingVertical: 6,
                        borderRadius: radius.full,
                        borderWidth: 1,
                        borderColor:
                          reverseReason === preset ? colors.primary : colors.border,
                        backgroundColor:
                          reverseReason === preset ? colors.primaryLight : colors.surface,
                      }}
                    >
                      <Text
                        style={{
                          ...typography.caption,
                          color:
                            reverseReason === preset
                              ? colors.primaryDark
                              : colors.textSecondary,
                          fontWeight: reverseReason === preset ? '700' : '500',
                        }}
                      >
                        {preset}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <CustomInput
                  label="Reason for Reversal"
                  value={reverseReason}
                  onChangeText={setReverseReason}
                  placeholder="Enter reason..."
                />
                {modalError ? <ErrorMessage message={modalError} /> : null}
                <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs }}>
                  <View style={{ flex: 1 }}>
                    <CustomButton
                      title="Cancel"
                      variant="outline"
                      onPress={() => setReverseTarget(null)}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <CustomButton
                      title={reverseMutation.isPending ? 'Reversing...' : 'Confirm Undo'}
                      disabled={reverseMutation.isPending || !reverseReason.trim()}
                      onPress={() =>
                        reverseMutation.mutate({
                          paymentId: reverseTarget.paymentId,
                          reason: reverseReason.trim(),
                        })
                      }
                    />
                  </View>
                </View>
              </View>
            ) : null}
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const surface = {
  backgroundColor: colors.surface,
  borderRadius: radius.lg,
  borderWidth: StyleSheet.hairlineWidth,
  borderColor: colors.border,
} as const;

const center = { alignItems: 'center', justifyContent: 'center' } as const;
const action = { ...center, flex: 1, height: 40, borderRadius: radius.md } as const;
const bold = { ...typography.caption, fontWeight: '700' } as const;
const muted = { ...typography.caption, color: colors.textSecondary } as const;

const styles = StyleSheet.create({
  summaryGrid: {
    ...surface,
    ...shadows.sm,
    flexDirection: 'row',
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    borderTopWidth: 4,
    borderTopColor: colors.primaryDark,
  },
  sumCard: { flex: 1, alignItems: 'center', paddingVertical: spacing.md },
  sumLabel: { ...muted, fontSize: 11 },
  sumValue: { ...typography.h2, color: colors.textPrimary },
  totalsRow: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  totalBox: { ...surface, flex: 1, padding: spacing.md, borderLeftWidth: 4, borderLeftColor: colors.primary },
  totalLabel: muted,
  totalValue: { ...typography.h3, marginTop: 2 },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.successLight,
  },
  successText: { ...bold, color: colors.primaryDark, flex: 1 },
  filterSection: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.sm },
  searchRow: { gap: spacing.xs },
  searchInputWrap: { width: '100%' },
  dateFilter: { width: '100%' },
  searchIcon: { position: 'absolute', left: 12, top: 16 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, alignItems: 'center' },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  chipText: { ...muted, fontWeight: '600' },
  chipTextActive: { color: colors.primaryDark, fontWeight: '800' },
  clearBtn: { paddingHorizontal: spacing.sm, paddingVertical: 6 },
  clearText: { ...bold, color: colors.error },
  pad: { padding: spacing.lg },
  list: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing['3xl'] },
  card: { ...surface, ...shadows.sm, padding: spacing.lg, borderLeftWidth: 4, borderLeftColor: colors.primary },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: spacing.sm },
  studentName: { ...typography.h3, color: colors.textPrimary, letterSpacing: -0.2 },
  studentMeta: { ...muted, marginTop: 3 },
  amountsRow: {
    flexDirection: 'row',
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.background,
  },
  amountCol: { flex: 1 },
  amountLabel: muted,
  amountVal: { ...typography.bodySmall, fontWeight: '800', color: colors.textPrimary, marginTop: 2 },
  cardFooter: { marginTop: spacing.md, gap: spacing.sm },
  footerInfoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  invoiceNo: { ...muted, flexShrink: 1 },
  paidDateText: { ...bold, color: colors.success },
  collectBtn: { height: 36, paddingHorizontal: spacing.lg },
  footerActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  receiptBtn: { ...action, flexDirection: 'row', gap: 5, backgroundColor: colors.primaryLight },
  receiptBtnText: { ...bold, color: colors.primaryDark },
  undoBtn: { ...action, borderWidth: 1, borderColor: colors.error },
  undoBtnText: { ...bold, color: colors.error },
  collectActionBtn: { ...action, flex: 1.4, backgroundColor: colors.primaryDark },
  collectActionText: { ...bold, color: colors.textInverse },
  completedPill: { ...action, backgroundColor: colors.successLight },
  completedPillText: { ...bold, color: colors.success },
  receiptHeader: {
    alignItems: 'center',
    paddingBottom: spacing.md,
    marginBottom: spacing.sm,
    borderBottomWidth: 3,
    borderBottomColor: colors.primaryDark,
  },
  receiptBrand: { ...typography.h3, color: colors.primaryDark },
  receiptSub: { ...muted, marginTop: 2 },
  receiptRows: { marginBottom: spacing.md },
  receiptRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 7,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  receiptTotalBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.primaryDark,
    borderRadius: radius.md,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  receiptTotalLabel: { ...typography.bodySmall, fontWeight: '700', color: colors.textInverse },
  receiptTotalVal: { ...typography.h2, color: colors.textInverse },
  downloadBtn: { ...action, height: 46, flexDirection: 'row', gap: 6, borderWidth: 1, borderColor: colors.primary },
  downloadBtnText: { ...typography.button, color: colors.primaryDark },
  shareBtn: { ...action, height: 46, flexDirection: 'row', gap: 8, backgroundColor: colors.primaryDark },
  shareBtnText: { ...typography.button, color: colors.textInverse },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: spacing.lg },
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalCard: { ...surface, padding: spacing.xl },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  modalTitle: { ...typography.h3, color: colors.textPrimary },
  modalSub: { ...muted, marginTop: 2 },
  modalSummary: {
    flexDirection: 'row',
    backgroundColor: colors.background,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  modalSumItem: { flex: 1 },
  methodLabel: { ...typography.bodySmall, fontWeight: '600', color: colors.textPrimary, marginBottom: spacing.xs },
  modalActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
});
