import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { source } from '@/lib/source';
import { linearProjectHome } from '@/lib/linear';
import { storybookUrl } from '@/components/storybook-embed';
import { ThemeBar } from '@/components/docs-theme';

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* Fumadocs offsets its sidebar and table of contents by --fd-banner-height, so the sticky bar below pushes them down. */}
      <style>{':root { --fd-banner-height: 2.75rem; }'}</style>
      <ThemeBar />
      <DocsLayout
        tree={source.pageTree}
        nav={{ title: <span className="brand"><span className="brand-mark">s</span>Spartan</span>, url: '/docs' }}
        sidebar={{ defaultOpenLevel: 1 }}
        links={[
          { text: 'Storybook', url: storybookUrl(), external: true },
          { text: 'Project (Linear)', url: linearProjectHome, external: true },
        ]}
      >
        {children}
      </DocsLayout>
    </>
  );
}
