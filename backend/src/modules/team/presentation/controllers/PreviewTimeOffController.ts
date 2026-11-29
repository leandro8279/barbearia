import { PreviewTimeOffDTO } from '@/modules/team/application/dtos/PreviewTimeOffDTO';
import { PreviewTimeOffOutput } from '@/modules/team/application/use-cases/PreviewTimeOffUseCase';
import { previewTimeOffBodySchema } from '@/modules/team/presentation/validators/previewTimeOff.schema';

import { HttpStatus } from '@/shared/constants/HttpStatus';
import { IController, IRequest, IResponse } from '@/shared/interfaces/HttpInterface';
import { IUseCase } from '@/shared/interfaces/UseCaseInterface';

export class PreviewTimeOffController implements IController {
  constructor(private readonly previewTimeOffUseCase: IUseCase<PreviewTimeOffDTO, PreviewTimeOffOutput>) {}

  async handle(request: IRequest): Promise<IResponse> {
    const { reason: _reason, ...input } = previewTimeOffBodySchema.parse(request.body);

    const result = await this.previewTimeOffUseCase.execute(input);
    if (result.isLeft()) throw result.value;

    return { statusCode: HttpStatus.OK, body: result.value };
  }
}
