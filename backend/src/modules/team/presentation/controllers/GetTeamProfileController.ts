import { GetTeamProfileDTO } from '@/modules/team/application/dtos/GetTeamProfileDTO';
import { GetTeamProfileOutput } from '@/modules/team/application/use-cases/GetTeamProfileUseCase';
import { updateTeamMemberParamsSchema } from '@/modules/team/presentation/validators/updateTeamMember.schema';

import { HttpStatus } from '@/shared/constants/HttpStatus';
import { IController, IRequest, IResponse } from '@/shared/interfaces/HttpInterface';
import { IUseCase } from '@/shared/interfaces/UseCaseInterface';

export class GetTeamProfileController implements IController {
  constructor(private readonly getTeamProfileUseCase: IUseCase<GetTeamProfileDTO, GetTeamProfileOutput>) {}

  async handle(request: IRequest): Promise<IResponse> {
    const { id } = updateTeamMemberParamsSchema.parse(request.params ?? {});

    const result = await this.getTeamProfileUseCase.execute({ id });
    if (result.isLeft()) throw result.value;

    return { statusCode: HttpStatus.OK, body: result.value };
  }
}
