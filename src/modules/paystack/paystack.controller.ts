import { Controller, Post, Get, Req, Res, type RawBodyRequest } from '@nestjs/common';
import type { Request, Response } from 'express';
import { AppLogger } from 'src/logger/winston.logger';
import { type ApiResponse } from 'src/types/api.types';
import {
  type InitiateMpesaStkPushApiResponse,
  type PaymentVerifyApiResponse,
} from './types/paystack.types';
import { PaystackService } from './paystack.service';
import { PaystackError } from './paystack.errors';
import { PAYSTACK_REFERENCE_PATTERN } from './types/paystack-client.types';

@Controller('paystack')
export class PaystackController {
  constructor(
    private readonly logger: AppLogger,
    private readonly paystackService: PaystackService,
  ) {}

  @Post('mpesa/stk-push')
  async initiateMpesaStkPush(@Req() req: Request, @Res() res: Response): Promise<Response> {
    try {
      const payload: unknown = req.body;

      const result = await this.paystackService.initiateMpesaStkPush(payload);

      const response: InitiateMpesaStkPushApiResponse = {
        success: true,
        message: `Successfully initiated mpesa stk push`,
        data: result,
      };

      return res.status(200).json(response);
    } catch (error) {
      this.logger.error(`Error initiating mpesa stk push`, { error });

      const response: ApiResponse = {
        success: false,
        message: `${error}`,
      };

      return res.status(500).json(response);
    }
  }

  @Get('mpesa/verify/:reference')
  async verifyPayment(@Req() req: Request, @Res() res: Response): Promise<Response> {
    const reference = this.normalizeReference(req.params.reference);

    if (reference === undefined) {
      const response: ApiResponse = {
        success: false,
        message: `Payment reference is required`,
      };

      return res.status(400).json(response);
    }

    try {
      const result = await this.paystackService.getPaymentVerification(reference);

      const response: PaymentVerifyApiResponse = {
        success: true,
        message: `Successfully verified payment`,
        data: result,
      };

      return res.status(200).json(response);
    } catch (error) {
      this.logger.error(`Error verifying payment`, { error });

      const response: ApiResponse = {
        success: false,
        message: `${error}`,
      };

      return res.status(this.resolveErrorStatus(error)).json(response);
    }
  }

  @Post('webhook')
  async handleWebhookEvent(
    @Req() req: RawBodyRequest<Request>,
    @Res() res: Response,
  ): Promise<Response> {
    try {
      const rawBody = req.rawBody;
      const paystackHeader = this.normalizeSignatureHeader(req.headers['x-paystack-signature']);

      const webhookEvent = await this.paystackService.handleWebhookEvent(rawBody, paystackHeader);

      const response: ApiResponse = {
        success: true,
        message: 'Successfully received paystack webhook event',
        data: webhookEvent,
      };

      return res.status(200).json(response);
    } catch (error) {
      this.logger.error('Error handling paystack webhook', { error });

      const response: ApiResponse = {
        success: false,
        message: `${error}`,
      };

      return res.status(this.resolveErrorStatus(error)).json(response);
    }
  }

  private normalizeReference(value: string | string[] | undefined): string | undefined {
    const candidate = Array.isArray(value) ? value[0] : value;

    if (candidate === undefined || !PAYSTACK_REFERENCE_PATTERN.test(candidate)) {
      return undefined;
    }

    return candidate;
  }

  private resolveErrorStatus(error: unknown): number {
    if (error instanceof PaystackError && error.statusCode !== undefined) {
      return error.statusCode;
    }

    return 500;
  }

  private normalizeSignatureHeader(header: string | string[] | undefined): string | undefined {
    if (header === undefined) {
      return undefined;
    }

    return Array.isArray(header) ? header[0] : header;
  }
}
