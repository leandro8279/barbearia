import { SaveTeamScheduleDTO } from '@/modules/team/application/dtos/SaveTeamScheduleDTO';
import { SaveTeamScheduleOutput } from '@/modules/team/application/use-cases/SaveTeamScheduleUseCase';
import { saveTeamScheduleBodySchema, saveTeamScheduleParamsSchema } from '@/modules/team/presentation/validators/saveTeamSchedule.schema';

import { HttpStatus } from '@/shared/constants/HttpStatus';
import { UnauthorizedError } from '@/shared/errors/UnauthorizedError';
import { IController, IRequest, IResponse } from '@/shared/interfaces/HttpInterface';
import { IUseCase } from '@/shared/interfaces/UseCaseInterface';

export class SaveTeamScheduleController implements IController {
  constructor(private readonly saveTeamScheduleUseCase: IUseCase<SaveTeamScheduleDTO, SaveTeamScheduleOutput>) {}

  async handle(request: IRequest): Promise<IResponse> {
    if (!request.user) throw new UnauthorizedError('Token não informado');

    const { id } = saveTeamScheduleParamsSchema.parse(request.params ?? {});
    const body = saveTeamScheduleBodySchema.parse(request.body);

    const result = await this.saveTeamScheduleUseCase.execute({ ...body, barberId: id, actorId: request.user.id });
    if (result.isLeft()) throw result.value;

    return { statusCode: HttpStatus.OK, body: result.value };
  }
}
