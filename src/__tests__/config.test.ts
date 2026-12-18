import { describe, expect, it } from 'vitest';
import { getProviderChecklist } from '@/config/env';
import { YCCE_BRANCHES, YCCE_INFO } from '@/config/ycce';

describe('Platform Config & Authentic YCCE Data', () => {
  it('contains authentic YCCE Nagpur institution metadata', () => {
    expect(YCCE_INFO.established).toBe(1984);
    expect(YCCE_INFO.campusVideoUrl).toBe('https://youtu.be/dWSctQQX-fA');
    expect(YCCE_INFO.address).toContain('Wanadongri');
    expect(YCCE_INFO.emails.principal).toBe('principal@ycce.edu');
  });

  it('includes authentic B.Tech branches without duplicates', () => {
    const codes = YCCE_BRANCHES.map((b) => b.code);
    expect(new Set(codes).size).toBe(codes.length);
    expect(codes).toContain('CT');
    expect(codes).toContain('CSE');
    expect(codes).toContain('IT');
    expect(codes).toContain('AIDS');
    expect(codes).toContain('ETC');
    expect(codes).toContain('ME');
    expect(codes).toContain('CE');
    expect(codes).toContain('EL');
  });

  it('reports honest provider setup checklist entries', () => {
    const checklist = getProviderChecklist();
    expect(checklist.map((i) => i.id)).toEqual(['supabase', 'firebase', 'payments', 'ai']);
    const supabaseItem = checklist.find((i) => i.id === 'supabase');
    expect(supabaseItem?.detail).toContain('fqnnvkwyukmonwittvge.supabase.co');
  });
});
