import { env, logger } from '@/config';
import { AppDataSource } from '@/config/database';

import { TypeOrmBarberRepository, TypeOrmServiceRepository } from '@/modules/catalog/infra/repositories';
import { TypeOrmUnitRepository } from '@/modules/settings/infra/repositories';
import {
  CreateTeamProfileUseCase,
  CreateTimeOffUseCase,
  InviteTeamUserUseCase,
  ListTeamBarbersUseCase,
  ListTeamServiceCatalogUseCase,
  ListTeamUsersUseCase,
  ListTimeOffBarbersUseCase,
  PreviewTeamScheduleUseCase,
  PreviewTimeOffUseCase,
  UpdateTeamMemberUseCase,
} from '@/modules/team/application/use-cases';
import { TypeOrmTeamInviteRepository, TypeOrmTeamRepository, TypeOrmTimeOffRepository } from '@/modules/team/infra/repositories/';
import {
  CreateTeamProfileController,
  CreateTimeOffController,
  InviteTeamUserController,
  ListTeamBarbersController,
  ListTeamServiceCatalogController,
  ListTeamUsersController,
  ListTimeOffBarbersController,
  PreviewTeamScheduleController,
  PreviewTimeOffController,
  UpdateTeamMemberController,
} from '@/modules/team/presentation/controllers';
import { buildTeamRoutes } from '@/modules/team/presentation/routes/team.routes';
import { TypeOrmUserRepository } from '@/modules/users';

import { makeAuthMiddleware } from '@/shared/middlewares/Auth.middleware';
import { mailProvider, tokenProvider } from '@/shared/providers';
import { TypeOrmAuditLogger } from '@/shared/providers/audit/TypeOrmAuditLogger';

import { Router } from 'express';

export function makeTeamModule(): Router {
  const userRepository = new TypeOrmUserRepository(AppDataSource);
  const inviteRepository = new TypeOrmTeamInviteRepository(AppDataSource);
  const teamRepository = new TypeOrmTeamRepository(AppDataSource);
  const auditLogger = new TypeOrmAuditLogger(AppDataSource, logger);
  const barberRepository = new TypeOrmBarberRepository(AppDataSource);
  const serviceRepository = new TypeOrmServiceRepository(AppDataSource);
  const timeOffRepository = new TypeOrmTimeOffRepository(AppDataSource);
  const unitRepository = new TypeOrmUnitRepository(AppDataSource);

  return buildTeamRoutes(
    {
      listTeamUsers: new ListTeamUsersController(new ListTeamUsersUseCase(userRepository)),

      inviteTeamUser: new InviteTeamUserController(
        new InviteTeamUserUseCase(userRepository, inviteRepository, mailProvider, auditLogger, `${env.WEB_URL}/reset-password`),
      ),
      updateTeamMember: new UpdateTeamMemberController(new UpdateTeamMemberUseCase(userRepository, teamRepository, auditLogger)),
      listTeamBarbers: new ListTeamBarbersController(new ListTeamBarbersUseCase(barberRepository)),
      listTeamServiceCatalog: new ListTeamServiceCatalogController(new ListTeamServiceCatalogUseCase(serviceRepository)),
      listTimeOffBarbers: new ListTimeOffBarbersController(new ListTimeOffBarbersUseCase(barberRepository)),
      previewTimeOff: new PreviewTimeOffController(new PreviewTimeOffUseCase(timeOffRepository)),
      previewTeamSchedule: new PreviewTeamScheduleController(new PreviewTeamScheduleUseCase(timeOffRepository, unitRepository)),
      createTeamProfile: new CreateTeamProfileController(
        new CreateTeamProfileUseCase(
          userRepository,
          teamRepository,
          barberRepository,
          serviceRepository,
          mailProvider,
          auditLogger,
          `${env.WEB_URL}/reset-password`,
        ),
      ),
      createTimeOff: new CreateTimeOffController(new CreateTimeOffUseCase(timeOffRepository, auditLogger)),
    },
    makeAuthMiddleware(tokenProvider, userRepository),
  );
}
