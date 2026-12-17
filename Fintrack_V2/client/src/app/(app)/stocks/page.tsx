import { redirect } from 'next/navigation';
import { sectionHref } from '@/lib/wealth/section';

export default function Page() {
  redirect(sectionHref('markets', 'stocks'));
}
