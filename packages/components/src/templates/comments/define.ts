import { SpComments } from './sp-comments.js';

if (!customElements.get('sp-comments')) customElements.define('sp-comments', SpComments);

export { SpComments };
export type { CommentItem, CommentPerson, CommentReaction, CommentsReactDetail, CommentsReplyDetail, CommentsSubmitDetail, CommentsToggleDetail } from './sp-comments.js';
