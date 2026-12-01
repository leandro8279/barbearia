import { SaveBookingSettingsDTO } from '@/modules/settings/application/dtos/SaveBookingSettingsDTO';
import { SaveBookingSettingsOutput } from '@/modules/settings/application/use-cases/SaveBookingSettingsUseCase';
import { saveBookingSettingsBodySchema } from '@/modules/settings/presentation/validators/saveBookingSettings.schema';

import { HttpStatus } from '@/shared/constants/HttpStatus';
import { UnauthorizedError } from '@/shared/errors/UnauthorizedError';
import { IController, IRequest, IResponse } from '@/shared/interfaces/HttpInterface';
import { IUseCase } from '@/shared/interfaces/UseCaseInterface';

export class SaveBookingSettingsController implements IController {
  constructor(private readonly saveBookingSettingsUseCase: IUseCase<SaveBookingSettingsDTO, SaveBookingSettingsOutput>) {}

  async handle(request: IRequest): Promise<IResponse> {
    if (!request.user) throw new UnauthorizedError('Token não informado');

    const body = saveBookingSettingsBodySchema.parse(request.body);

    const result = await this.saveBookingSettingsUseCase.execute({ ...body, actorId: request.user.id });
    if (result.isLeft()) throw result.value;

    return { statusCode: HttpStatus.OK, body: result.value };
  }
}
