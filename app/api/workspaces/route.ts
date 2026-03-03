import { NextResponse } from 'next/server';
import { readWorkspaceForUser } from '@/global_actions/database/workspaceCRUD';

export async function GET() {
  const { result, error } = await readWorkspaceForUser();

  if (error) {
    return NextResponse.json({ error }, { status: 401 });
  }

  return NextResponse.json({ workspaces: result ?? [] });
}
