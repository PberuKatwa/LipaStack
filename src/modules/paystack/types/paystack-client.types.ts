import { z } from 'zod';

export const paystackMobileMoneyProviderSchema = z.enum([
  'mpesa',
  'mtn',
  'atl',
  'vod',
  'orange',
  'wave',
  'mpesa_offline',
  'mptill',
]);

export type PaystackMobileMoneyProvider = z.infer<typeof paystackMobileMoneyProviderSchema>;

export const paystackChargeRequestSchema = z.object({
  email: z.email(),
  amount: z.number().int().positive(),
  currency: z.string().length(3),
  mobile_money: z.object({
    phone: z.string().min(9),
    provider: paystackMobileMoneyProviderSchema,
  }),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export type PaystackChargeRequest = z.infer<typeof paystackChargeRequestSchema>;

export const paystackChargeResponseSchema = z.object({
  status: z.boolean(),
  message: z.string(),
  data: z.object({
    reference: z.string(),
    status: z.string(),
    display_text: z.string().optional(),
  }),
});

export type PaystackChargeResponse = z.infer<typeof paystackChargeResponseSchema>;

export const paystackTransactionAuthorizationSchema = z.object({
  authorization_code: z.string().nullish(),
  bin: z.string().nullish(),
  last4: z.string().nullish(),
  channel: z.string().nullish(),
  card_type: z.string().nullish(),
  bank: z.string().nullish(),
  brand: z.string().nullish(),
  country_code: z.string().nullish(),
  reusable: z.boolean().nullish(),
  signature: z.string().nullish(),
  account_name: z.string().nullish(),
  receiver_bank: z.string().nullish(),
  receiver_bank_account_number: z.string().nullish(),
});

export type PaystackTransactionAuthorization = z.infer<
  typeof paystackTransactionAuthorizationSchema
>;

export const paystackVerifyTransactionResponseSchema = z.object({
  status: z.boolean(),
  message: z.string(),
  data: z.object({
    id: z.number(),
    reference: z.string(),
    status: z.string(),
    receipt_number: z.string().nullish(),
    amount: z.number(),
    currency: z.string(),
    channel: z.string(),
    gateway_response: z.string().nullish(),
    paid_at: z.string().nullish(),
    created_at: z.string().nullish(),
    message: z.string().nullish(),
    authorization: paystackTransactionAuthorizationSchema.nullish(),
    metadata: z.unknown().nullish(),
    log: z.unknown().nullish(),
  }),
});

export type PaystackVerifyTransactionResponse = z.infer<
  typeof paystackVerifyTransactionResponseSchema
>;

export const PAYSTACK_REFERENCE_PATTERN = /^[A-Za-z0-9._=-]{1,100}$/;

export const PAYSTACK_CHARGE_SUCCESS_EVENT = 'charge.success';

export const paystackWebhookEventSchema = z.object({
  event: z.string().min(1),
  data: z.record(z.string(), z.unknown()),
});

export type PaystackWebhookEvent = z.infer<typeof paystackWebhookEventSchema>;

export const paystackWebhookCustomerSchema = z.object({
  id: z.number(),
  email: z.string().nullish(),
  customer_code: z.string().min(1),
  first_name: z.string().nullish(),
  last_name: z.string().nullish(),
  phone: z.string().nullish(),
  risk_action: z.string().nullish(),
});

export type PaystackWebhookCustomer = z.infer<typeof paystackWebhookCustomerSchema>;

export const paystackChargeSuccessWebhookDataSchema = z.object({
  id: z.number(),
  domain: z.enum(['test', 'live']),
  status: z.string().min(1),
  reference: z.string().regex(PAYSTACK_REFERENCE_PATTERN),
  amount: z.number().int().nonnegative(),
  currency: z.string().length(3),
  channel: z.string().min(1),
  message: z.string().nullish(),
  gateway_response: z.string().nullish(),
  paid_at: z.iso.datetime().nullish(),
  created_at: z.iso.datetime().nullish(),
  ip_address: z.string().nullish(),
  metadata: z.record(z.string(), z.unknown()).nullish(),
  fees: z.number().nullish(),
  customer: paystackWebhookCustomerSchema.nullish(),
  authorization: paystackTransactionAuthorizationSchema.nullish(),
  order_id: z.string().nullish(),
  requested_amount: z.number().nullish(),
});

export type PaystackChargeSuccessWebhookData = z.infer<
  typeof paystackChargeSuccessWebhookDataSchema
>;
