import { prisma } from '@/lib/prisma';
import { hashPassword, signToken } from '@/lib/auth';
import { ok, err } from '@/lib/api-response';

export async function POST(request: Request) {
  try {
    const { username, email, password } = await request.json();
    if (!username || !email || !password) return err('请填写所有必填字段');
    if (username.length < 2 || username.length > 30) return err('用户名长度需要在 2-30 个字符之间');
    if (password.length < 6) return err('密码长度至少 6 个字符');

    const existing = await prisma.user.findFirst({
      where: { OR: [{ username }, { email }] },
    });
    if (existing) return err('用户名或邮箱已被注册');

    const hashedPassword = await hashPassword(password);
    const user = await prisma.user.create({
      data: { username, email, password: hashedPassword },
    });

    const token = signToken({ userId: user.id, username: user.username });
    const response = ok({ user: { id: user.id, username: user.username, email: user.email } });
    response.cookies.set('session', token, {
      httpOnly: true, secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax', maxAge: 7 * 24 * 60 * 60, path: '/',
    });
    return response;
  } catch (error) {
    console.error('Register error:', error);
    return err('注册失败，请稍后重试', 500);
  }
}
