import { z } from 'zod';
import { type ApiResponse } from 'src/types/api.types';

export enum PaymentStatus {
  PENDING = 'PENDING',
  SUCCESS = 'SUCCESS',
  FAILED = 'FAILED',
}

export enum PaymentChannel {
  MPESA_STK_PUSH = 'MPESA_STK_PUSH',
}

export const initiateMpesaPaymentSchema = z.object({
  amount: z.number().positive().max(1_000_000),
  email: z.email(),
  phone: z.string().regex(/^(?:\+?254|0)[17]\d{8}$/),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export type InitiateMpesaPaymentDto = z.infer<typeof initiateMpesaPaymentSchema>;

export interface InitiateMpesaPaymentResult {
  reference: string;
  channel: PaymentChannel;
  status: PaymentStatus;
  displayText: string;
}

export interface PaymentVerificationResult {
  reference: string;
  status: PaymentStatus;
  amount: number;
  currency: string;
  channel: string;
  gatewayResponse: string | null;
  paidAt: string | null;
}

export interface PaymentAuthorizationDetails {
  code: string | null;
  bin: string | null;
  last4: string | null;
  channel: string | null;
  bank: string | null;
  brand: string | null;
  countryCode: string | null;
  accountName: string | null;
  receiverBank: string | null;
  receiverBankAccountNumber: string | null;
}

export interface BasePaymentVerification {
  transactionId: number;
  receiptNumber: string | null;
  reference: string;
  status: PaymentStatus;
  gatewayResponse: string | null;
  amount: number;
  paidAt: string | null;
  createdAt: string | null;
}

export interface PaymentVerificationDetails extends BasePaymentVerification {
  paystackStatus: string;
  currency: string;
  channel: string;
  authorization: PaymentAuthorizationDetails | null;
  metadata: unknown;
  log: unknown;
}

// export interface PaystackWebhookResponse {
//
//
//
// }
// export interface PaystackWebhookResponse {
//
// }

// eventtt {
//   event: 'charge.success',
//   data: {
//     id: 6797498291,
//     domain: 'live',
//     status: 'success',
//     reference: '45ljw5qqzoy2b0h',
//     amount: 100,
//     message: 'madePayment',
//     gateway_response: 'Approved',
//     paid_at: '2026-11-25T04:11:06.000Z',
//     created_at: '2026-11-25T04:10:54.000Z',
//     channel: 'mobile_money',
//     currency: 'KES',
//     ip_address: '172.31.144.156',
//     metadata: { orderId: 'ORD-TEST-001', source: 'bruno' },
//     fees_breakdown: { amount: 2, formula: null, type: 'paystack' },
//     log: null,
//     fees: 2,
//     fees_split: null,
//     authorization: {
//       authorization_code: 'AUTH_my0azq1z19',
//       bin: '071XXX',
//       last4: 'X021',
//       exp_month: '12',
//       exp_year: '9999',
//       channel: 'mobile_money',
//       card_type: '',
//       bank: 'M-PESA',
//       country_code: 'KE',
//       brand: 'M-pesa',
//       reusable: false,
//       signature: null,
//       account_name: null,
//       receiver_bank_account_number: null,
//       receiver_bank: null
//     },
//     customer: {
//       id: 392355037,
//       first_name: null,
//       last_name: null,
//       email: 'test@example.com',
//       customer_code: 'CUS_83yzmxtke9k0haf',
//       phone: null,
//       metadata: null,
//       risk_action: 'default',
//       international_format_phone: null
//     },
//     plan: {},
//     subaccount: {},
//     split: {},
//     order_id: null,
//     paidAt: '2026-11-25T04:11:06.000Z',
//     requested_amount: 100,
//     pos_transaction_data: null,
//     source: {
//       type: 'api',
//       source: 'merchant_api',
//       entry_point: 'transaction_initialize',
//       identifier: null
//     }
//   }
// }

export type InitiateMpesaStkPushApiResponse = ApiResponse<InitiateMpesaPaymentResult>;

export type PaymentStatusApiResponse = ApiResponse<PaymentVerificationResult>;

export type PaymentVerifyApiResponse = ApiResponse<BasePaymentVerification>;
