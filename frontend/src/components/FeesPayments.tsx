import { useEffect, useState } from 'react';
import { CreditCard, ReceiptText, RefreshCw } from 'lucide-react';
import API from '../api';
import { User } from '../types';

interface FeeItem {
  id: number;
  student_id: number;
  student__name?: string;
  student_name?: string;
  student__register_no?: string;
  student_register_no?: string;
  semester: number;
  amount_due: number | string;
  amount_paid: number | string;
  due_date: string | null;
  fine_amount?: number | string;
  fine_reason?: string;
  fee_type?: string;
}

interface PaymentItem {
  id: number;
  studentName?: string;
  student_name?: string;
  feeId?: number;
  fee_id?: number;
  orderId?: string;
  order_id?: string;
  paymentId?: string;
  payment_id?: string;
  amount: number | string;
  currency?: string;
  status: string;
  receiptNo?: string;
  receipt_no?: string;
  createdAt?: string;
  created_at?: string;
  paidAt?: string | null;
  paid_at?: string | null;
}

async function loadRazorpay(): Promise<boolean> {
  if ((window as Window & { Razorpay?: unknown }).Razorpay) return true;
  await new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Unable to load payment gateway'));
    document.body.appendChild(script);
  });
  return Boolean((window as Window & { Razorpay?: unknown }).Razorpay);
}

export default function FeesPayments({ user }: { user: User }) {
  const [fees, setFees] = useState<FeeItem[]>([]);
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyFee, setBusyFee] = useState<number | null>(null);
  const studentId = user.role === 'student' ? user.id : user.role === 'parent' ? user.studentId : undefined;

  const refresh = async () => {
    setLoading(true);
    try {
      const [feeResponse, paymentResponse] = await Promise.all([
        API.get<FeeItem[]>('fees/'),
        API.get<PaymentItem[]>('payments/history/', { params: studentId ? { student_id: studentId } : undefined }),
      ]);
      const visibleFees = (user.role === 'student' || user.role === 'parent')
        ? feeResponse.data.filter((fee) => String(fee.student_id) === String(studentId))
        : feeResponse.data;
      setFees(visibleFees);
      setPayments(paymentResponse.data || []);
    } catch (err) {
      console.error('Failed to load fees/payments:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void refresh(); }, [user.id, user.role]);

  const payFee = async (fee: FeeItem) => {
    const pending = Math.max(Number(fee.amount_due || 0) + Number(fee.fine_amount || 0) - Number(fee.amount_paid || 0), 0);
    if (!pending) return;
    setBusyFee(fee.id);
    try {
      const { data } = await API.post('payments/create-order/', { fee_id: fee.id, amount: pending });
      if (data.mode === 'razorpay') {
        await loadRazorpay();
        const Razorpay = (window as Window & { Razorpay?: new (options: Record<string, unknown>) => { open: () => void } }).Razorpay;
        if (!Razorpay) throw new Error('Payment gateway is unavailable');
        const checkout = new Razorpay({
          key: data.key_id,
          amount: data.amount,
          currency: data.currency,
          name: 'EduAttend',
          description: `Semester ${fee.semester} fee`,
          order_id: data.order_id,
          prefill: { name: user.name, email: user.email },
          handler: async (response: Record<string, string>) => {
            await API.post('payments/verify/', response);
            await refresh();
          },
          theme: { color: '#2563eb' },
        });
        checkout.open();
      } else {
        const studentDisplayName = fee.student__name || fee.student_name || user.name;
        const ok = window.confirm(`TEST PAYMENT MODE\nPay ₹${pending.toFixed(2)} for ${studentDisplayName}?`);
        if (ok) {
          await API.post('payments/verify/', {
            order_id: data.order_id,
            payment_id: `test_payment_${Date.now()}`,
            payment_method: 'test',
          });
          await refresh();
          alert('Test payment successful.');
        }
      }
    } catch (error) {
      console.error(error);
      alert('Payment could not be started.');
    } finally {
      setBusyFee(null);
    }
  };

  const receipt = async (paymentId: number) => {
    try {
      const { data } = await API.get(`payments/${paymentId}/receipt/`);
      const item = data.receipt || {};
      const receiptNo = item.receiptNo || item.receipt_no || `REC-${paymentId}`;
      const text = [
        '========================================',
        '       EDUATTEND PAYMENT RECEIPT        ',
        '========================================',
        `Receipt No  : ${receiptNo}`,
        `Student Name: ${item.studentName || item.student_name || 'Student'}`,
        `Register No : ${item.registerNo || item.register_no || 'N/A'}`,
        `Department  : ${item.department || 'N/A'}`,
        `Semester    : ${item.semester ?? 'N/A'}`,
        `Fee Type    : ${item.feeType || item.fee_type || 'Tuition Fee'}`,
        `Amount Paid : ₹${Number(item.amount || 0).toFixed(2)}`,
        `Status      : ${item.status || 'captured'}`,
        `Payment ID  : ${item.paymentId || item.payment_id || 'N/A'}`,
        `Order ID    : ${item.orderId || item.order_id || 'N/A'}`,
        `Date        : ${item.paidAt ? new Date(item.paidAt).toLocaleString() : new Date().toLocaleString()}`,
        '========================================',
        'Thank you for your payment.',
      ].join('\n');
      const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${receiptNo}.txt`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to download receipt:', err);
      alert('Could not download receipt.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Fees & Payments</h1>
          <p className="text-sm text-slate-500">View dues, make online payments and track receipts.</p>
        </div>
        <button
          onClick={() => void refresh()}
          className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 transition shadow-sm"
          title="Refresh fees"
        >
          <RefreshCw size={18} />
        </button>
      </div>

      {loading ? (
        <div className="rounded-2xl bg-white p-8 text-center text-slate-500 border border-slate-100 shadow-sm">
          Loading fees...
        </div>
      ) : (
        <div className="grid gap-4">
          {fees.map((fee) => {
            const pending = Math.max(
              Number(fee.amount_due || 0) + Number(fee.fine_amount || 0) - Number(fee.amount_paid || 0),
              0
            );
            return (
              <div
                key={fee.id}
                className="rounded-2xl bg-white border border-slate-100 p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div>
                  <h3 className="font-semibold text-slate-800">
                    Semester {fee.semester} Fee {fee.fee_type ? `(${fee.fee_type})` : ''}
                  </h3>
                  <p className="text-sm text-slate-500 mt-0.5">
                    Due ₹{Number(fee.amount_due || 0).toFixed(2)} • Paid ₹{Number(fee.amount_paid || 0).toFixed(2)} • Fine ₹{Number(fee.fine_amount || 0).toFixed(2)}
                  </p>
                  <p className="mt-1 font-semibold text-slate-700">
                    Pending: <span className={pending > 0 ? 'text-amber-600' : 'text-emerald-600'}>₹{pending.toFixed(2)}</span>
                  </p>
                </div>
                {pending > 0 ? (
                  <button
                    disabled={busyFee === fee.id}
                    onClick={() => void payFee(fee)}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white font-medium hover:bg-blue-700 transition disabled:opacity-50 shadow-sm"
                  >
                    <CreditCard size={17} />
                    {busyFee === fee.id ? 'Processing...' : 'Pay Now'}
                  </button>
                ) : (
                  <span className="inline-flex items-center px-3.5 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 text-sm font-semibold border border-emerald-100">
                    Paid
                  </span>
                )}
              </div>
            );
          })}
          {fees.length === 0 && (
            <div className="rounded-2xl bg-white p-8 text-center text-slate-500 border border-slate-100 shadow-sm">
              No fee records found.
            </div>
          )}
        </div>
      )}

      <div className="rounded-2xl bg-white border border-slate-100 p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <ReceiptText size={18} className="text-blue-600" />
          <h2 className="font-semibold text-slate-800">Payment History</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left border-b border-slate-100 text-slate-400 font-medium">
                <th className="py-3">Receipt No</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Date</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((payment) => {
                const recNo = payment.receiptNo || payment.receipt_no || `REC-${payment.id}`;
                const dateStr = payment.paidAt || payment.paid_at || payment.createdAt || payment.created_at;
                const formattedDate = dateStr ? new Date(dateStr).toLocaleString() : 'N/A';
                const amt = Number(payment.amount || 0);

                return (
                  <tr key={payment.id} className="border-b border-slate-50 hover:bg-slate-50/50">
                    <td className="py-3 font-medium text-slate-800">{recNo}</td>
                    <td className="font-semibold text-slate-900">₹{amt.toFixed(2)}</td>
                    <td>
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold uppercase ${
                        payment.status === 'captured' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-700'
                      }`}>
                        {payment.status}
                      </span>
                    </td>
                    <td className="text-slate-500">{formattedDate}</td>
                    <td className="text-right">
                      <button
                        className="text-blue-600 hover:text-blue-800 font-medium text-xs bg-blue-50 px-2.5 py-1 rounded-lg transition"
                        onClick={() => void receipt(payment.id)}
                      >
                        Download Receipt
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {payments.length === 0 && (
          <p className="text-slate-500 text-center py-6">No payment history found.</p>
        )}
      </div>
    </div>
  );
}

