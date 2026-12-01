import { PreviewTeamScheduleDTO } from '@/modules/team/application/dtos/PreviewTeamScheduleDTO';
import { PreviewTeamScheduleOutput } from '@/modules/team/application/use-cases/PreviewTeamScheduleUseCase';
import { previewTeamScheduleBodySchema, previewTeamScheduleParamsSchema } from '@/modules/team/presentation/validators/previewTeamSchedule.schema';

import { HttpStatus } from '@/shared/constants/HttpStatus';
import { IController, IRequest, IResponse } from '@/shared/interfaces/HttpInterface';
import { IUseCase } from '@/shared/interfaces/UseCaseInterface';

export class PreviewTeamScheduleController implements IController {
  constructor(private readonly previewTeamScheduleUseCase: IUseCase<PreviewTeamScheduleDTO, PreviewTeamScheduleOutput>) {}

  async handle(request: IRequest): Promise<IResponse> {
    const { id } = previewTeamScheduleParamsSchema.parse(request.params ?? {});
    const { days } = previewTeamScheduleBodySchema.parse(request.body);

    const result = await this.previewTeamScheduleUseCase.execute({ barberId: id, days });
    if (result.isLeft()) throw result.value;

    return { statusCode: HttpStatus.OK, body: result.value };
  }
}
