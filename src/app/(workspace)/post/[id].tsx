import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { PostPreview } from "@/components/post";
import { Body, Button, Card, Confirm, Failure, Heading, Loading, Notice, Screen } from "@/components/ui";
import { useAction, useResource } from "@/hooks/async";
import { postsApi, schedulesApi } from "@/services/postpilot";
import { composerActions, useAppDispatch, useAppSelector } from "@/store";
import { formatDate } from "@/utils/date";

export default function PostDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const business = useAppSelector((state) => state.session.business);
  const dispatch = useAppDispatch();
  const [confirm, setConfirm] = useState(false);
  const [message, setMessage] = useState("");
  const action = useAction();
  const { data: post, loading, error, refresh } = useResource(useCallback(() => postsApi.get(id), [id]), 30000);
  return <Screen>
    <Heading title="Post details" back={() => router.canGoBack() ? router.back() : router.replace("/posts")} />
    {error ? <Failure message={error} retry={() => void refresh()} /> : null}
    {!post && loading && <Loading label="Loading post…" />}
    {post && <>
      <PostPreview {...post} businessName={business?.businessName || ""} />
      <Card>
        {post.nextRunAt ? <Body subtle>{post.status === "failed" ? "Failed occurrence" : "Next run"} · {formatDate(post.nextRunAt, post.scheduleTimezone || undefined)} · {post.scheduleTimezone}</Body> : null}
        <Notice message={action.error} /><Notice message={message} kind="success" />
        <Button label="Edit post" icon="create-outline" variant="secondary" disabled={action.busy}
          onPress={() => { dispatch(composerActions.edit(post)); router.push("/preview"); }} />
        <Button label={post.scheduleId ? "Manage schedule" : "Schedule post"} icon="calendar-outline" disabled={action.busy}
          onPress={() => router.push({ pathname: "/schedule", params: { postId: id, ...(post.scheduleId ? { id: post.scheduleId } : {}) } })} />
        {post.status === "failed" && post.scheduleId && <Button label="Retry publication" icon="refresh"
          variant="secondary" busy={action.busy} onPress={() => void action.run(async () => {
            if (!post.scheduleId) return;
            await schedulesApi.retry(post.scheduleId);
            await refresh();
            setMessage("Publication retry queued.");
          })} />}
        <Button label="Delete post" icon="trash-outline" variant="danger" disabled={action.busy} onPress={() => setConfirm(true)} />
      </Card>
    </>}
    <Confirm open={confirm} title="Delete this post?" detail="This removes the post, its schedule, and its entries from your internal feed."
      action="Delete post" busy={action.busy} onCancel={() => setConfirm(false)} onConfirm={() => {
        setConfirm(false);
        void action.run(async () => {
          await postsApi.remove(id);
          router.replace("/posts");
        });
      }} />
  </Screen>;
}
