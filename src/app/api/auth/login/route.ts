import { prisma } from '@/lib/prisma';
import { verifyPassword, signToken } from '@/lib/auth';
import { ok, err } from '@/lib/api-response';

export async function POST(request: Request) {
  try {
    const { login, password } = await request.json();
    if (!login || !password) return err('请填写用户名/邮箱和密码');

    const user = await prisma.user.findFirst({
      where: { OR: [{ username: login }, { email: login }] },
    });
    if (!user) return err('用户不存在或密码错误');

    const valid = await verifyPassword(password, user.password);
    if (!valid) return err('用户不存在或密码错误');

    const token = signToken({ userId: user.id, username: user.username });
    const response = ok({ user: { id: user.id, username: user.username, email: user.email } });
    response.cookies.set('session', token, {
      httpOnly: true, secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax', maxAge: 7 * 24 * 60 * 60, path: '/',
    });
    return response;
  } catch (error) {
    console.error('Login error:', error);
    return err('登录失败，请稍后重试', 500);
  }
}
