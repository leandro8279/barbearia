import { CreateTeamProfileDTO } from '@/modules/team/application/dtos/CreateTeamProfileDTO';
import { CreateTeamProfileOutput } from '@/modules/team/application/use-cases/CreateTeamProfileUseCase';
import { createTeamProfileBodySchema } from '@/modules/team/presentation/validators/createTeamProfile.schema';

import { HttpStatus } from '@/shared/constants/HttpStatus';
import { UnauthorizedError } from '@/shared/errors/UnauthorizedError';
import { IController, IRequest, IResponse } from '@/shared/interfaces/HttpInterface';
import { IUseCase } from '@/shared/interfaces/UseCaseInterface';

export class CreateTeamProfileController implements IController {
  constructor(private readonly createTeamProfileUseCase: IUseCase<CreateTeamProfileDTO, CreateTeamProfileOutput>) {}

  async handle(request: IRequest): Promise<IResponse> {
    if (!request.user) throw new UnauthorizedError('Token não informado');

    const { services, ...body } = createTeamProfileBodySchema.parse(request.body);

    const result = await this.createTeamProfileUseCase.execute({
      ...body,
      services: services
        .filter(({ assigned }) => assigned)
        .map(({ serviceId, commissionPct }) => ({ serviceId, commissionPct: commissionPct ?? null })),
      actorId: request.user.id,
    });
    if (result.isLeft()) throw result.value;

    return { statusCode: HttpStatus.CREATED, body: result.value };
  }
}
