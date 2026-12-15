# @busyhour/feeds

Opt-in activity feeds, threaded comments, reactions, and social follow helper built on `@busyhour/client`.

## Quick start

```ts
import { createBusyHourClient } from "@busyhour/client";
import { createFeedsClient } from "@busyhour/feeds";

const client = createBusyHourClient({ token: sessionJwt });
const feeds = createFeedsClient(client);

const { data: post } = await feeds.createActivity({
  verb: "post",
  body: "Hello world!",
});

await feeds.createComment(post.id, { body: "Nice post!" });
await feeds.addActivityReaction(post.id, { type: "like", score: 1 });
```

## API

### Activities

- `createActivity(body)` — `POST /v1/activities`.
- `listActivities(query?)` — `GET /v1/activities` (`userId`, `verb`, `following`, `after`, `limit`).
- `getActivity(activityId)` — `GET /v1/activities/{activityId}`.
- `updateActivity(activityId, body)` — `PATCH /v1/activities/{activityId}`.
- `deleteActivity(activityId)` — `DELETE /v1/activities/{activityId}`.

### Comments

- `createComment(activityId, body)` — `POST /v1/activities/{activityId}/comments`.
- `listComments(activityId, query?)` — `GET /v1/activities/{activityId}/comments` (`parentCommentId`, `after`, `limit`).
- `getComment(commentId)` — `GET /v1/comments/{commentId}`.
- `updateComment(commentId, body)` — `PATCH /v1/comments/{commentId}`.
- `deleteComment(commentId)` — `DELETE /v1/comments/{commentId}`.

### Reactions

- `getActivityReactions(activityId)` — `GET /v1/activities/{activityId}/reactions`.
- `addActivityReaction(activityId, body)` — `POST /v1/activities/{activityId}/reactions`.
- `removeActivityReaction(activityId, query)` — `DELETE /v1/activities/{activityId}/reactions`.
- `getCommentReactions(commentId)` — `GET /v1/comments/{commentId}/reactions`.
- `addCommentReaction(commentId, body)` — `POST /v1/comments/{commentId}/reactions`.
- `removeCommentReaction(commentId, query)` — `DELETE /v1/comments/{commentId}/reactions`.

### Social graph

- `followUser(userId)` — `POST /v1/users/{userId}/follow`.
- `unfollowUser(userId)` — `DELETE /v1/users/{userId}/follow`.
- `getMyFollowing(query?)` — `GET /v1/users/me/following`.
- `getMyFollowers(query?)` — `GET /v1/users/me/followers`.
- `getMyFollowCounts()` — `GET /v1/users/me/follow-counts`.
- `getUserFollowCounts(userId)` — `GET /v1/users/{userId}/follow-counts`.
- `getUserFollowing(userId, query?)` — `GET /v1/users/{userId}/following`.
- `getUserFollowers(userId, query?)` — `GET /v1/users/{userId}/followers`.
