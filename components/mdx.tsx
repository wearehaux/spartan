import defaultMdxComponents from 'fumadocs-ui/mdx';
import { Tab, Tabs } from 'fumadocs-ui/components/tabs';
import type { MDXComponents } from 'mdx/types';
import { Scale, Swatches } from './swatches';
import { StorybookEmbed, StorybookLink } from './storybook-embed';
import { ComponentPreview } from './component-preview';
import { CodeTabs } from './docs/code-tabs';
import { ApiTable } from './docs/api-table';
import { Change, Changelog, LogEntry, LogMonth } from './docs/changelog';
import { CodeFence } from './docs/code-block';
import { Anatomy, ApiRows, Callout, Do, Dont, Frame, Guidance, LiveTable, Notes, PackageFacts, Sample, StyleTiles, Table } from './docs/doc-parts';
import { Fact, Inside, Lead, Looks, Milestone, Status, Timeline } from './docs/home';
import { Live } from './docs/live';
import { Playground } from './docs/playground';
import { DeltaRule, KeysRule, MotionAxis, MotionTrack, Panel, Panels, SpeechRule } from './docs/panels';

export function getMDXComponents(components?: MDXComponents): MDXComponents {
  return {
    ...defaultMdxComponents,
    pre: CodeFence,
    table: Table,
    Callout,
    Tab,
    Tabs,
    Swatches,
    Scale,
    StorybookEmbed,
    StorybookLink,
    ComponentPreview,
    // The component and template page kit: usage code tabs, the API table, and the Accessibility and Motion cards.
    Playground,
    PackageFacts,
    ApiRows,
    Live,
    LiveTable,
    Guidance,
    Do,
    Dont,
    Sample,
    Anatomy,
    Frame,
    StyleTiles,
    Notes,
    Changelog,
    LogMonth,
    LogEntry,
    Change,
    CodeTabs,
    ApiTable,
    Panels,
    Panel,
    KeysRule,
    SpeechRule,
    DeltaRule,
    MotionTrack,
    MotionAxis,
    // The docs home.
    Fact,
    Lead,
    Looks,
    Timeline,
    Milestone,
    Inside,
    Status,
    ...components,
  };
}
