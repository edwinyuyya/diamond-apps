import { NextResponse } from 'next/server';
import { requireAdmin } from '../../../../lib/admin-auth';
import { getSettings, saveSettings } from '../../../../lib/settings';
import { THEMES } from '../../../../lib/config';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  const deny = await requireAdmin(req);
  if (deny) return deny;
  return NextResponse.json({ settings: await getSettings({ fresh: true }) });
}

// Body: { theme: 'normal' | 'natal' }
export async function PUT(req) {
  const deny = await requireAdmin(req);
  if (deny) return deny;
  const { theme } = await req.json().catch(() => ({}));
  if (!THEMES.includes(theme)) return NextResponse.json({ error: 'Tema tidak dikenal' }, { status: 400 });
  return NextResponse.json({ settings: await saveSettings({ theme }) });
}
