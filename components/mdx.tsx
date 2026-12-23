import defaultMdxComponents from 'fumadocs-ui/mdx';
import { Callout } from 'fumadocs-ui/components/callout';
import { Tab, Tabs } from 'fumadocs-ui/components/tabs';
import type { MDXComponents } from 'mdx/types';
import { Scale, Swatches } from './swatches';
import { StorybookEmbed, StorybookLink } from './storybook-embed';
import { ComponentPreview } from './component-preview';
import { CodeTabs } from './docs/code-tabs';
import { ApiTable } from './docs/api-table';
import { DeltaRule, KeysRule, MotionAxis, MotionTrack, Panel, Panels, SpeechRule } from './docs/panels';

export function getMDXComponents(components?: MDXComponents): MDXComponents {
  return {
    ...defaultMdxComponents,
    Callout,
    Tab,
    Tabs,
    Swatches,
    Scale,
    StorybookEmbed,
    StorybookLink,
    ComponentPreview,
    // The component and template page kit: usage code tabs, the API table, and the Accessibility and Motion cards.
    CodeTabs,
    ApiTable,
    Panels,
    Panel,
    KeysRule,
    SpeechRule,
    DeltaRule,
    MotionTrack,
    MotionAxis,
    ...components,
  };
}
