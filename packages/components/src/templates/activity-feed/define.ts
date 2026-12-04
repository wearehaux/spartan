import { SpActivityFeed } from './sp-activity-feed.js';

if (!customElements.get('sp-activity-feed')) customElements.define('sp-activity-feed', SpActivityFeed);

export { SpActivityFeed };
export type { ActivityFeedFilterDetail, ActivityFeedVariant, ActivityFilter, ActivityIcon, ActivityItem } from './sp-activity-feed.js';
