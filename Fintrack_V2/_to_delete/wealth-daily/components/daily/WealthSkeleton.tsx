import { Skeleton } from '@/components/ui/Skeleton';

export function WealthSkeleton() {
  return (
    <div className="ft-paper" aria-busy="true" aria-label="Loading your paper">
      <Skeleton style={{ height: 12, width: '100%', marginBottom: 14 }} />
      <Skeleton style={{ height: 86, width: '60%', margin: '0 auto 16px' }} />
      <Skeleton style={{ height: 40, width: '100%', marginBottom: 22 }} />
      <Skeleton style={{ height: 14, width: 120, marginBottom: 12 }} />
      <Skeleton style={{ height: 64, width: '70%', marginBottom: 18 }} />
      <Skeleton style={{ height: 240, width: '100%' }} />
    </div>
  );
}
