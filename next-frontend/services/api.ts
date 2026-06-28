import axios, { AxiosInstance } from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000';

// Access token lives only in memory — wiped on page refresh, never in storage.
// Restored automatically on mount via silent POST /auth/refresh (uses HttpOnly cookie).
let memoryAccessToken: string | null = null;

export function setMemoryAccessToken(token: string | null): void {
  memoryAccessToken = token;
}

export function getMemoryAccessToken(): string | null {
  return memoryAccessToken;
}

const api: AxiosInstance = axios.create({
  baseURL: API_URL,
  // Required so the browser sends the HttpOnly refresh-token cookie cross-origin
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  if (memoryAccessToken) {
    config.headers.Authorization = `Bearer ${memoryAccessToken}`;
  }
  return config;
});

api.interceptors.response.use(
  (r) => r,
  async (error) => {
    const orig = error.config;
    if (error.response?.status === 401 && !orig._retry) {
      orig._retry = true;
      try {
        // Browser automatically sends HttpOnly cookie to /auth/refresh — no token in body needed
        const { data } = await axios.post<{ accessToken: string }>(
          `${API_URL}/auth/refresh`,
          {},
          { withCredentials: true },
        );
        memoryAccessToken = data.accessToken;
        orig.headers.Authorization = `Bearer ${data.accessToken}`;
        return api(orig);
      } catch {
        memoryAccessToken = null;
        // Let the caller redirect to /login — don't navigate here (no window.location)
      }
    }
    return Promise.reject(error);
  },
);

export type Role = 'ADMIN' | 'RESEARCHER' | 'CLIENT';

export interface User {
  id: string;
  login: string;
  email: string;
  avatarUrl?: string;
  role: Role;
}

export interface WaterBody {
  id: string;
  name: string;
  description?: string;
  location?: string;
  lat?: number;
  lng?: number;
  devices?: Device[];
  createdAt: string;
  updatedAt: string;
}

export interface Device {
  id: string;
  name?: string; // Target pathogen detected by this Single Target MIP biosensor
  description?: string;
  waterBodyId?: string;
  waterBody?: WaterBody;
  createdAt: string;
  updatedAt: string;
}

export interface BiosensorTelemetry {
  id: string;
  deviceId: string;
  topic: string;
  measuredAt: string;
  rctBaselineOhm?: number;
  rctMeasuredOhm?: number;
  deltaRctPercent?: number;
  concentrationCfuMl?: number;
  lodCfuMl?: number;
  payload: Record<string, unknown>;
  createdAt: string;
}

export type RecordBiosensorTelemetry = Pick<
  BiosensorTelemetry,
  | 'deviceId'
  | 'topic'
  | 'measuredAt'
  | 'rctBaselineOhm'
  | 'rctMeasuredOhm'
  | 'deltaRctPercent'
  | 'concentrationCfuMl'
  | 'lodCfuMl'
  | 'payload'
>;

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
}

export const authLogin = (email: string, password: string) =>
  api.post<AuthResponse>('/auth/login', { email, password }).then((r) => r.data);

export const authRegister = (login: string, email: string, password: string) =>
  api
    .post<AuthResponse>('/auth/register', { login, email, password })
    .then((r) => r.data);

export const authRefresh = () =>
  api.post<{ accessToken: string }>('/auth/refresh').then((r) => r.data);

export const authLogout = () =>
  api.post('/auth/logout').then((r) => r.data);

export const fetchWaterBodies = () =>
  api.get<WaterBody[]>('/water-bodies').then((r) => r.data);

export const fetchWaterBody = (id: string) =>
  api.get<WaterBody>(`/water-bodies/${id}`).then((r) => r.data);

export const fetchDevicesByWaterBody = (waterBodyId: string) =>
  api
    .get<Device[]>(`/devices/by-waterbody/${waterBodyId}`)
    .then((r) => r.data);

export const fetchTelemetryByDevice = (deviceId: string) =>
  api
    .get<BiosensorTelemetry[]>(`/telemetry/device/${deviceId}`)
    .then((r) => r.data);

export const fetchTelemetryByWaterBody = (waterBodyId: string) =>
  api
    .get<BiosensorTelemetry[]>(`/telemetry/waterbody/${waterBodyId}`)
    .then((r) => r.data);

export const recordTelemetry = (dto: RecordBiosensorTelemetry) =>
  api
    .post<BiosensorTelemetry>('/telemetry/record', dto)
    .then((r) => r.data);

export interface WaterBodyDto {
  name: string;
  description?: string;
  location?: string;
  lat?: number;
  lng?: number;
}

export const createWaterBody = (dto: WaterBodyDto) =>
  api.post<WaterBody>('/water-bodies', dto).then((r) => r.data);

export const updateWaterBody = (id: string, dto: Partial<WaterBodyDto>) =>
  api.patch<WaterBody>(`/water-bodies/${id}`, dto).then((r) => r.data);

export const deleteWaterBody = (id: string) =>
  api.delete(`/water-bodies/${id}`).then((r) => r.data);

export const fetchDevices = () =>
  api.get<Device[]>('/devices').then((r) => r.data);

export interface DeviceDto {
  id?: string;
  name?: string;
  description?: string;
  waterBodyId?: string | null;
}

export const createDevice = (dto: DeviceDto) =>
  api.post<Device>('/devices', dto).then((r) => r.data);

export const updateDevice = (id: string, dto: DeviceDto) =>
  api.patch<Device>(`/devices/${id}`, dto).then((r) => r.data);

export const fetchUsers = () =>
  api.get<User[]>('/users').then((r) => r.data);

export const updateUser = (id: string, dto: { role: Role }) =>
  api.patch<User>(`/users/${id}`, dto).then((r) => r.data);

export const deleteUser = (id: string) =>
  api.delete(`/users/${id}`).then((r) => r.data);

export default api;
