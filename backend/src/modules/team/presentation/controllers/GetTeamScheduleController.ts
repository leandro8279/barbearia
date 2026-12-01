import { GetTeamScheduleDTO } from '@/modules/team/application/dtos/GetTeamScheduleDTO';
import { GetTeamScheduleOutput } from '@/modules/team/application/use-cases/GetTeamScheduleUseCase';
import { getTeamScheduleParamsSchema } from '@/modules/team/presentation/validators/getTeamSchedule.schema';

import { HttpStatus } from '@/shared/constants/HttpStatus';
import { IController, IRequest, IResponse } from '@/shared/interfaces/HttpInterface';
import { IUseCase } from '@/shared/interfaces/UseCaseInterface';

export class GetTeamScheduleController implements IController {
  constructor(private readonly getTeamScheduleUseCase: IUseCase<GetTeamScheduleDTO, GetTeamScheduleOutput>) {}

  async handle(request: IRequest): Promise<IResponse> {
    const { id } = getTeamScheduleParamsSchema.parse(request.params ?? {});

    const result = await this.getTeamScheduleUseCase.execute({ id });
    if (result.isLeft()) throw result.value;

    return { statusCode: HttpStatus.OK, body: result.value };
  }
}
