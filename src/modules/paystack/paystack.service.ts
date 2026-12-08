import { Injectable } from '@nestjs/common';
import { AppLogger } from 'src/logger/winston.logger';
import { parseWithSchema } from 'src/utils/zod/parse-schema';
import { PaystackClient } from './paystack.client';
import {
  PAYSTACK_CHARGE_SUCCESS_EVENT,
  paystackChargeSuccessWebhookDataSchema,
  paystackWebhookEventSchema,
  type PaystackChargeRequest,
} from './types/paystack-client.types';
import {
  BasePaymentVerification,
  type InitiateMpesaPaymentResult,
  initiateMpesaPaymentSchema,
  PaymentChannel,
} from './types/paystack.types';
import {
  convertAmountFromSubunit,
  convertAmountToSubunit,
  DEFAULT_DISPLAY_TEXT,
  mapPaystackStatus,
  MPESA_CURRENCY,
  normalizeKenyanPhone,
} from './paystack.utils';
import { ConfigService } from '@nestjs/config';
import { type PaystackEnvironment } from 'src/config/env.types';
import { createHmac, timingSafeEqual } from 'crypto';
import { PaystackError, PaystackWebhookError } from './paystack.errors';

@Injectable()
export class PaystackService {
  constructor(
    private readonly logger: AppLogger,
    private readonly paystackClient: PaystackClient,
    private readonly configService: ConfigService,
  ) {}

  async initiateMpesaStkPush(payload: unknown): Promise<InitiateMpesaPaymentResult> {
    const parsedPayload = parseWithSchema(
      initiateMpesaPaymentSchema,
      payload,
      'Initiate Mpesa Request',
    );

    const chargeRequest: PaystackChargeRequest = {
      email: parsedPayload.email,
      amount: convertAmountToSubunit(parsedPayload.amount),
      currency: MPESA_CURRENCY,
      mobile_money: {
        phone: normalizeKenyanPhone(parsedPayload.phone),
        provider: 'mpesa',
      },
    };

    if (parsedPayload.metadata !== undefined) {
      chargeRequest.metadata = parsedPayload.metadata;
    }

    const response = await this.paystackClient.initiateCharge(chargeRequest);

    const result: InitiateMpesaPaymentResult = {
      reference: response.data.reference,
      channel: PaymentChannel.MPESA_STK_PUSH,
      status: mapPaystackStatus(response.data.status),
      displayText: response.data.display_text ?? DEFAULT_DISPLAY_TEXT,
    };

    this.logger.info('Successfully initiated mpesa stk push');
    return result;
  }

  async getPaymentVerification(reference: string): Promise<BasePaymentVerification> {
    const response = await this.paystackClient.verifyTransaction(reference);

    return {
      transactionId: response.data.id,
      receiptNumber: response.data.receipt_number ?? null,
      reference: response.data.reference,
      status: mapPaystackStatus(response.data.status),
      gatewayResponse: response.data.gateway_response ?? null,
      amount: convertAmountFromSubunit(response.data.amount),
      paidAt: response.data.paid_at ?? null,
      createdAt: response.data.created_at ?? null,
    };
  }

  async handleWebhookEvent(
    rawBody: Buffer | undefined,
    signatureHeader: string | undefined,
  ): Promise<BasePaymentVerification> {
    if (rawBody === undefined) throw new PaystackError('Missing raw request body', 400);
    if (signatureHeader === undefined)
      throw new PaystackWebhookError('Paystack Signature Header is missing ', 401);
    if (!this.isValidSignature(rawBody, signatureHeader))
      throw new PaystackWebhookError('Paystack signature is invalid', 401);

    const event = parseWithSchema(
      paystackWebhookEventSchema,
      JSON.parse(rawBody.toString('utf-8')),
      'Paystack webhook event',
    );

    if (event.event !== PAYSTACK_CHARGE_SUCCESS_EVENT)
      throw new PaystackWebhookError('Received unhandled Paystack webhook event', 400);

    const chargeData = parseWithSchema(
      paystackChargeSuccessWebhookDataSchema,
      event.data,
      'Paystack charge.success event data',
    );

    const verifiedPayment = await this.getPaymentVerification(chargeData.reference);

    this.logger.info('Received Paystack charge.success webhook event', {
      event: event.event,
      reference: chargeData.reference,
      verifiedStatus: verifiedPayment.status,
    });

    return verifiedPayment;
  }

  private isValidSignature(rawBody: Buffer, receivedSignature: string): boolean {
    const secretKey = this.configService.getOrThrow<PaystackEnvironment['secretKey']>('secretKey');
    const expectedSignature = createHmac('sha512', secretKey).update(rawBody).digest('hex');
    const expectedBuffer = Buffer.from(expectedSignature, 'utf-8');
    const receivedBuffer = Buffer.from(receivedSignature, 'utf-8');

    if (expectedBuffer.length !== receivedBuffer.length) return false;

    return timingSafeEqual(expectedBuffer, receivedBuffer);
  }
}
