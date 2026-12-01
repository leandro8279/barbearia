import { ExpressControllerAdapter } from '@/shared/adapters/ExpressRouteAdapter';
import { IController } from '@/shared/interfaces/HttpInterface';
import { requirePermission } from '@/shared/middlewares/RequirePermission.middleware';

import { RequestHandler, Router } from 'express';

export interface TeamControllers {
  listTeamUsers: IController;
  inviteTeamUser: IController;
  updateTeamMember: IController;
  listTeamBarbers: IController;
  listTeamServiceCatalog: IController;
  listTimeOffBarbers: IController;
  previewTimeOff: IController;
  previewTeamSchedule: IController;
  createTeamProfile: IController;
  createTimeOff: IController;
  getTeamSchedule: IController;
  saveTeamSchedule: IController;
  getTeamProfile: IController;
}

export function buildTeamRoutes(controllers: TeamControllers, auth: RequestHandler): Router {
  const router = Router();

  router.get('/admin/users', auth, requirePermission('team.manage'), ExpressControllerAdapter(controllers.listTeamUsers));
  router.post('/admin/users/invite', auth, requirePermission('team.manage'), ExpressControllerAdapter(controllers.inviteTeamUser));
  router.patch('/admin/users/:id', auth, requirePermission('team.manage'), ExpressControllerAdapter(controllers.updateTeamMember));
  router.get('/admin/team', auth, ExpressControllerAdapter(controllers.listTeamBarbers));
  router.get('/admin/team/services', auth, requirePermission('team.write'), ExpressControllerAdapter(controllers.listTeamServiceCatalog));
  router.get('/admin/team/timeoff/barbers', auth, requirePermission('team.write'), ExpressControllerAdapter(controllers.listTimeOffBarbers));
  router.post('/admin/team/timeoff/preview', auth, requirePermission('team.write'), ExpressControllerAdapter(controllers.previewTimeOff));
  router.post('/admin/team/:id/schedule/preview', auth, requirePermission('team.write'), ExpressControllerAdapter(controllers.previewTeamSchedule));
  router.post('/admin/team', auth, requirePermission('team.write'), ExpressControllerAdapter(controllers.createTeamProfile));
  router.post('/admin/team/timeoff', auth, requirePermission('team.write'), ExpressControllerAdapter(controllers.createTimeOff));
  router.get('/admin/team/:id/schedule', auth, requirePermission('team.write'), ExpressControllerAdapter(controllers.getTeamSchedule));
  router.patch('/admin/team/:id/schedule', auth, requirePermission('team.write'), ExpressControllerAdapter(controllers.saveTeamSchedule));
  router.get('/admin/team/:id', auth, requirePermission('team.write'), ExpressControllerAdapter(controllers.getTeamProfile));

  return router;
}
