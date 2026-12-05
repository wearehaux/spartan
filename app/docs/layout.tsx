import { source } from '@/lib/source';
import { DocsShell } from '@/components/docs/shell';

export default function Layout({ children }: { children: React.ReactNode }) {
  return <DocsShell tree={source.pageTree}>{children}</DocsShell>;
}
