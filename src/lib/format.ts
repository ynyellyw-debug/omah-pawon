export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const abs = Math.abs(safe).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return safe < 0 ? `− Rp ${abs}` : `Rp ${abs}`;
}

export function formatTimeId(iso: string): string {
  try {
    const d = new Date(iso);
    return new Intl.DateTimeFormat('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: 'short',
    }).format(d);
  } catch {
    return iso;
  }
}

export function formatClockOnly(iso: string): string {
  try {
    const d = new Date(iso);
    return new Intl.DateTimeFormat('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(d);
  } catch {
    return iso;
  }
}
