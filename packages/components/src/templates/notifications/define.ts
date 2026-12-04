import { SpNotifications } from './sp-notifications.js';

if (!customElements.get('sp-notifications')) customElements.define('sp-notifications', SpNotifications);

export { SpNotifications };
export type {
  NotificationActor,
  NotificationItem,
  NotificationKind,
  NotificationResponse,
  NotificationsOpenDetail,
  NotificationsReadDetail,
  NotificationsRespondDetail,
  NotificationsTab,
  NotificationsTabChangeDetail,
  NotificationsVariant,
} from './sp-notifications.js';
