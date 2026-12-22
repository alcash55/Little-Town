import { getApiOrigin } from '../../utils/getApiOrigin';
import type { LoginData, LoginResponse } from './loginModalTypes';

export async function requestLogin(username: string, password: string): Promise<LoginData> {
  const response = await fetch(`${getApiOrigin()}/api/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify({ username, password }),
  });

  const data: LoginResponse = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.error ? data.error : 'Login failed');
  }
  return data.data;
}
