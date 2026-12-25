import { router } from "expo-router";
import { useState } from "react";
import { ContentFields, PostPreview } from "@/components/post";
import { Button, Card, Empty, Heading, Notice, Screen, SectionTitle, layout } from "@/components/ui";
import { useAction } from "@/hooks/async";
import { composerActions, saveComposer, useAppDispatch, useAppSelector } from "@/store";
import { checkContent } from "@/utils/forms";

export default function Preview() {
  const { draft, business } = useAppSelector((state) => ({ draft: state.composer, business: state.session.business }),
    (a, b) => a.draft === b.draft && a.business === b.business);
  const dispatch = useAppDispatch();
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState<"draft" | "schedule" | null>(null);
  const action = useAction();
  function back() { if (router.canGoBack()) router.back(); else router.replace("/create"); }
  if (!draft.title && !editing) return <Screen>
    <Heading title="Post preview" back={back} />
    <Empty title="Add content to preview a post" action={<Button label="Open content editor" onPress={() => router.replace("/create")} />} />
  </Screen>;
  function save(next: "draft" | "schedule") {
    void action.run(async () => {
      checkContent(draft);
      setMessage("");
      setSaving(next);
      try {
        const post = await saveComposer();
        if (next === "schedule") {
          router.push({ pathname: "/schedule", params: { postId: post.id, ...(post.scheduleId ? { id: post.scheduleId } : {}) } });
        } else setMessage("Post saved.");
      } finally { setSaving(null); }
    });
  }
  return <Screen>
    <Heading title="Post preview" back={back} />
    <PostPreview {...draft} businessName={business?.businessName || ""} />
    <Card style={layout.stack}>
      {editing && <><SectionTitle>Edit post</SectionTitle><ContentFields value={draft} change={(value) => {
        dispatch(composerActions.change(value)); setMessage("");
      }} /></>}
      <Button label={editing ? "Finish editing" : "Edit content"} icon="create-outline" variant="secondary" disabled={action.busy}
        onPress={() => { if (editing) void action.run(async () => { checkContent(draft); setEditing(false); }); else setEditing(true); }} />
      <Button label={draft.imageUrl ? "Change image" : "Add image"} icon="image-outline" variant="secondary"
        onPress={() => router.push({ pathname: "/image", params: { from: "preview" } })} disabled={action.busy} />
      <Notice message={action.error} /><Notice message={message} kind="success" />
      <Button label={draft.id ? "Save changes" : "Save as draft"} variant="secondary" onPress={() => save("draft")}
        busy={saving === "draft"} disabled={action.busy} />
      <Button label="Schedule post" icon="calendar-outline" onPress={() => save("schedule")}
        busy={saving === "schedule"} disabled={action.busy} />
    </Card>
  </Screen>;
}
