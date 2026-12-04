import { Request, Response } from 'express';
import { UserService } from '../../../services/web/usuarios/UserService';
import { AuthRequest } from '@lasecta/backend-comun/controllers/middlewares/auth';
import { Controlador, Get, Post, Put } from '@lasecta/backend-comun/controllers/rutas/decoradores';

@Controlador('/auth')
export class AuthController {
  constructor(private userService = new UserService()) {}

  @Post('/register')
  register = async (req: Request, res: Response) => {
    try {
      const { password, ...userData } = req.body;
      const result = await this.userService.registerUser(userData, password);
      res.status(201).json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  };

  @Post('/login')
  login = async (req: Request, res: Response) => {
    try {
      const { username, password, remember } = req.body;
      const result = await this.userService.loginUser(username, password, remember === true);
      res.status(200).json(result);
    } catch (error: any) {
      res.status(401).json({ error: error.message });
    }
  };

  @Get('/profile', { sesion: 'obligatoria' })
  getProfile = async (req: AuthRequest, res: Response) => {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }
      const profile = await this.userService.getProfile(req.user.id);
      res.status(200).json(profile);
    } catch (error: any) {
      res.status(404).json({ error: error.message });
    }
  };

  @Put('/profile', { sesion: 'obligatoria' })
  updateProfile = async (req: AuthRequest, res: Response) => {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }
      const profileData = req.body;
      const updatedProfile = await this.userService.updateProfile(req.user.id, profileData);
      res.status(200).json(updatedProfile);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  };

  @Get('/confirm')
  confirm = async (req: Request, res: Response) => {
    try {
      const token = req.query.token as string;
      const result = await this.userService.confirmUser(token);
      res.status(200).json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  };

  @Post('/forgot-password')
  forgotPassword = async (req: Request, res: Response) => {
    try {
      const result = await this.userService.requestPasswordReset(req.body?.email);
      res.status(200).json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  };

  @Post('/reset-password')
  resetPassword = async (req: Request, res: Response) => {
    try {
      const { token, password } = req.body ?? {};
      const result = await this.userService.resetPassword(token, password);
      res.status(200).json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  };

  @Post('/role-request', { sesion: 'obligatoria', respuesta: 'RoleRequestDto' })
  createRoleRequest = async (req: AuthRequest, res: Response) => {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'No autorizado' });
        return;
      }
      const { requestedRole } = req.body;
      const result = await this.userService.createRoleRequest(req.user.id, requestedRole);
      res.status(201).json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  };

  @Get('/role-requests/pending', { sesion: 'obligatoria', respuesta: 'RoleRequestDto[]' })
  listPendingRoleRequests = async (req: AuthRequest, res: Response) => {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'No autorizado' });
        return;
      }
      const result = await this.userService.listPendingRoleRequests(req.user.id);
      res.status(200).json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  };

  @Get('/role-requests/my', { sesion: 'obligatoria', respuesta: 'RoleRequestDto[]' })
  listMyRoleRequests = async (req: AuthRequest, res: Response) => {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'No autorizado' });
        return;
      }
      const result = await this.userService.listAllRoleRequestsForUser(req.user.id);
      res.status(200).json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  };

  @Put('/role-requests/:requestId/resolve', { sesion: 'obligatoria' })
  resolveRoleRequest = async (req: AuthRequest, res: Response) => {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'No autorizado' });
        return;
      }
      const { requestId } = req.params;
      const { approve } = req.body;
      const result = await this.userService.resolveRoleRequest(requestId as string, approve, req.user.id);
      res.status(200).json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  };

  @Get('/users', { sesion: 'obligatoria' })
  listUsers = async (req: AuthRequest, res: Response) => {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'No autorizado' });
        return;
      }
      const result = await this.userService.listUsers(req.user.id);
      res.status(200).json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  };

  @Put('/users/:userId/roles', { sesion: 'obligatoria' })
  updateUserRoles = async (req: AuthRequest, res: Response) => {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'No autorizado' });
        return;
      }
      const { userId } = req.params;
      const { roles } = req.body;
      const result = await this.userService.updateUserRoles(userId as string, roles, req.user.id);
      res.status(200).json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  };
}
